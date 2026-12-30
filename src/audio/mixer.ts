import type { Deck, Part } from './sequencer';
import { Synth, type Output } from './synth';
import type { Intensity, Score, ScoreEvent, SoundSettings } from './types';

const DUCKED = 0.32;
/** Nothing louder than this ever leaves the speakers: 0.93 is -0.6 dBFS. */
const CEILING = 0.93;
const HEADROOM = 3;

/** Ears hear a squared fader as even. */
const loudness = (volume: number): number => Math.max(0, Math.min(1, volume)) ** 2;
/** What the limiter used to add to the music, which goes past it. */
const MUSIC = 1.64;

/** Straight in the middle and rounder towards the ceiling, which it never crosses. */
function softClipCurve(): Float32Array<ArrayBuffer> {
  const curve = new Float32Array(2049);
  const knee = 0.7;
  for (let index = 0; index < curve.length; index += 1) {
    const input = ((index / (curve.length - 1)) * 2 - 1) * HEADROOM;
    const size = Math.abs(input);
    const bent = size < knee ? size : knee + (CEILING - knee) * Math.tanh((size - knee) / (CEILING - knee));
    curve[index] = Math.sign(input) * bent;
  }
  return curve;
}

/** A volume that moves in straight lines from wherever it will be by then, also in the middle of another move: no clicks. */
class Fader {
  readonly node: GainNode;
  private move: { from: number; to: number; at: number; seconds: number };

  constructor(context: BaseAudioContext, value: number, target: AudioNode) {
    this.node = context.createGain();
    this.node.gain.setValueAtTime(value, context.currentTime);
    this.node.connect(target);
    this.move = { from: value, to: value, at: 0, seconds: 0 };
  }

  fade(to: number, at: number, seconds: number): void {
    const { gain } = this.node;
    const { move } = this;
    const from = at < move.at + move.seconds ? move.from + (move.to - move.from) * Math.max(0, (at - move.at) / move.seconds) : move.to;
    gain.cancelScheduledValues(at);
    gain.linearRampToValueAtTime(from, at);
    gain.linearRampToValueAtTime(to, at + seconds);
    this.move = { from, to, at, seconds };
  }
}

/** The desk: two channels, a limiter for the effects, so that they never push the music down, and the mute at the very end. */
export class Mixer {
  readonly context: BaseAudioContext;
  readonly synth: Synth;
  /** Straight to the music fader: it sounds even while the song is stopped. */
  readonly music: GainNode;
  readonly effects: GainNode;
  private readonly songs: GainNode;
  private readonly duckGain: GainNode;
  private readonly output: GainNode;
  private readonly analyser: AnalyserNode;

  constructor(context: BaseAudioContext, settings: SoundSettings) {
    this.context = context;
    this.synth = new Synth(context);
    const gain = (value: number, to: AudioNode): GainNode => {
      const node = context.createGain();
      node.gain.value = value;
      node.connect(to);
      return node;
    };

    this.analyser = context.createAnalyser();
    this.analyser.fftSize = 32768;
    this.analyser.connect(context.destination);
    this.output = gain(settings.muted ? 0 : 1, this.analyser);
    const clipper = context.createWaveShaper();
    clipper.curve = softClipCurve();
    clipper.connect(this.output);
    const trim = gain(1 / HEADROOM, clipper);
    const limiter = context.createDynamicsCompressor();
    limiter.threshold.value = -10;
    limiter.knee.value = 6;
    limiter.ratio.value = 12;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.16;
    limiter.connect(trim);

    this.music = gain(loudness(settings.music) * MUSIC, trim);
    this.effects = gain(loudness(settings.effects), limiter);
    this.duckGain = gain(1, this.music);
    this.songs = gain(1, this.duckGain);
  }

  private slide(param: AudioParam, value: number, seconds: number): void {
    const now = this.context.currentTime;
    param.cancelScheduledValues(now);
    param.setValueAtTime(param.value, now);
    param.linearRampToValueAtTime(value, now + seconds);
  }

  setVolumes(settings: SoundSettings): void {
    this.slide(this.output.gain, settings.muted ? 0 : 1, 0.008);
    this.slide(this.music.gain, loudness(settings.music) * MUSIC, 0.03);
    this.slide(this.effects.gain, loudness(settings.effects), 0.03);
  }

  duck(on: boolean): void {
    this.slide(this.duckGain.gain, on ? DUCKED : 1, 0.25);
  }

  /** Cuts the notes that are already on their way when the music stops. */
  gate(open: boolean): void {
    this.slide(this.songs.gain, open ? 1 : 0, open ? 0.12 : 0.06);
  }

  /** Loudest sample of the last instants. */
  peak(): number {
    const samples = new Float32Array(this.analyser.fftSize);
    this.analyser.getFloatTimeDomainData(samples);
    return samples.reduce((loudest, sample) => Math.max(loudest, Math.abs(sample)), 0);
  }

  /** A song with its tune, its drums and what joins in later on faders of their own, and an echo in time with it. */
  openDeck(score: Score): Deck {
    const { context, synth } = this;
    const dry = context.createGain();
    dry.gain.value = score.gain;
    dry.connect(this.songs);
    const parts: Record<Part, Fader> = { tune: new Fader(context, 0, dry), drums: new Fader(context, 0, dry) };

    const echo = context.createDelay(2);
    echo.delayTime.value = score.echoTime;
    const damp = context.createBiquadFilter();
    damp.frequency.value = 2300;
    const feedback = context.createGain();
    feedback.gain.value = 0.34;
    const send = context.createGain();
    send.gain.value = 0.8;
    send.connect(echo).connect(damp).connect(parts.tune.node);
    damp.connect(feedback).connect(echo);

    const layers = ([0, 1, 2] as const).map((level) => {
      const [tune, drums, wet] = [parts.tune.node, parts.drums.node, send].map((target) => new Fader(context, level ? 0 : 1, target));
      return { faders: [tune, drums, wet], tune: { dry: tune.node, echo: wet.node } satisfies Output, drums: { dry: drums.node } satisfies Output };
    });

    return {
      play: (event: ScoreEvent, time: number, stepTime: number) =>
        synth.play(event, layers[event.level][event.drum ? 'drums' : 'tune'], time, stepTime),
      fade: (part: Part, to: number, at: number, seconds: number) => parts[part].fade(to, at, seconds),
      layer: (level: Intensity, to: number, at: number, seconds: number) => {
        for (const fader of layers[level].faders) fader.fade(to, at, seconds);
      },
      close: () => {
        dry.disconnect();
        // The echo feeds itself: cut the loop too, or it would never be freed.
        feedback.disconnect();
      },
    };
  }
}
