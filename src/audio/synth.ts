import { DRUMS, INSTRUMENTS, isNoise, type Instrument, type Layer, type Wave } from './instruments';
import type { ScoreEvent } from './types';

const DUTY: Partial<Record<Wave, number>> = { pulse25: 0.25, pulse12: 0.125 };
const HARMONICS = 40;
/** Close enough to silence for an exponential ramp, which cannot reach zero. */
const SILENCE = 0.0001;

/** Where a sound goes: straight out and, in part, to the echo. */
export interface Output {
  dry: AudioNode;
  echo?: AudioNode;
}

const hertz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

/** Makes sounds on a context, live or offline. It keeps nothing about what is playing. */
export class Synth {
  readonly context: BaseAudioContext;
  private readonly waves = new Map<Wave, PeriodicWave>();
  private noise: AudioBuffer | null = null;

  constructor(context: BaseAudioContext) {
    this.context = context;
  }

  private oscillator(wave: Wave, frequency: number, time: number): OscillatorNode {
    const oscillator = this.context.createOscillator();
    const duty = DUTY[wave];
    if (duty) oscillator.setPeriodicWave(this.pulse(wave, duty));
    else oscillator.type = wave as OscillatorType;
    oscillator.frequency.setValueAtTime(frequency, time);
    return oscillator;
  }

  /** The narrow pulses of old consoles, built from their harmonics so they do not alias. */
  private pulse(wave: Wave, duty: number): PeriodicWave {
    const known = this.waves.get(wave);
    if (known) return known;
    const real = new Float32Array(HARMONICS);
    for (let n = 1; n < HARMONICS; n += 1) real[n] = (2 / (n * Math.PI)) * Math.sin(n * Math.PI * duty);
    const created = this.context.createPeriodicWave(real, new Float32Array(HARMONICS));
    this.waves.set(wave, created);
    return created;
  }

  private noiseBuffer(): AudioBuffer {
    if (!this.noise) {
      const { sampleRate } = this.context;
      this.noise = this.context.createBuffer(1, sampleRate, sampleRate);
      const samples = this.noise.getChannelData(0);
      for (let index = 0; index < samples.length; index += 1) samples[index] = Math.random() * 2 - 1;
    }
    return this.noise;
  }

  /** Plays the layers of a drum or an effect. `ratio` moves them all up or down. */
  hit(layers: readonly Layer[], out: AudioNode, time: number, gain: number, ratio = 1): void {
    for (const [source, from, to, seconds, level, at = 0] of layers) {
      const start = time + at;
      const end = start + seconds;
      const envelope = this.context.createGain();
      envelope.gain.setValueAtTime(SILENCE, start);
      envelope.gain.exponentialRampToValueAtTime(level * gain, start + 0.003);
      envelope.gain.exponentialRampToValueAtTime(SILENCE, end);
      envelope.connect(out);

      let node: AudioScheduledSourceNode;
      let frequency: AudioParam;
      if (isNoise(source)) {
        const player = this.context.createBufferSource();
        player.buffer = this.noiseBuffer();
        player.loop = true;
        const filter = this.context.createBiquadFilter();
        filter.type = source;
        filter.Q.value = source === 'bandpass' ? 1.4 : 0.7;
        player.connect(filter).connect(envelope);
        node = player;
        frequency = filter.frequency;
      } else {
        const oscillator = this.oscillator(source, from * ratio, start);
        oscillator.connect(envelope);
        node = oscillator;
        frequency = oscillator.frequency;
      }
      frequency.setValueAtTime(from * ratio, start);
      frequency.exponentialRampToValueAtTime(to * ratio, end);
      node.start(start);
      node.stop(end + 0.02);
      node.onended = () => envelope.disconnect();
    }
  }

  tone(instrument: Instrument, midi: number, out: Output, time: number, seconds: number, velocity: number): void {
    const { context } = this;
    const frequency = hertz(midi);
    const end = time + seconds;
    const stop = end + instrument.release * 6;
    const peak = instrument.gain * velocity;

    const envelope = context.createGain();
    envelope.gain.setValueAtTime(0, time);
    envelope.gain.linearRampToValueAtTime(peak, time + instrument.attack);
    envelope.gain.setTargetAtTime(peak * instrument.sustain, time + instrument.attack, instrument.decay);
    envelope.gain.setTargetAtTime(0, Math.max(end, time + instrument.attack), instrument.release);

    let input: AudioNode = envelope;
    if (instrument.filter) {
      const filter = context.createBiquadFilter();
      filter.frequency.setValueAtTime(instrument.filter[0], time);
      filter.frequency.setTargetAtTime(instrument.filter[1], time, instrument.decay);
      filter.connect(envelope);
      input = filter;
    }

    const sources = [this.oscillator(instrument.wave, frequency, time)];
    sources[0].connect(input);
    if (instrument.partner) {
      const [ratio, level] = instrument.partner;
      const partner = this.oscillator(instrument.wave, frequency * ratio, time);
      const mix = context.createGain();
      mix.gain.value = level;
      partner.connect(mix).connect(input);
      sources.push(partner);
    }
    if (instrument.vibrato && seconds > 0.25) {
      const wobble = this.oscillator('sine', 5.4, time);
      const depth = context.createGain();
      depth.gain.setValueAtTime(0, time + 0.14);
      depth.gain.linearRampToValueAtTime(instrument.vibrato, time + 0.4);
      wobble.connect(depth);
      for (const source of sources) depth.connect(source.detune);
      sources.push(wobble);
    }

    const panner = context.createStereoPanner();
    panner.pan.value = instrument.pan ?? 0;
    envelope.connect(panner).connect(out.dry);
    if (out.echo && instrument.echo) {
      const send = context.createGain();
      send.gain.value = instrument.echo;
      panner.connect(send).connect(out.echo);
    }
    for (const source of sources) {
      source.start(time);
      source.stop(stop);
    }
    sources[0].onended = () => panner.disconnect();
  }

  /** Plays one event of a song. */
  play(event: ScoreEvent, out: Output, time: number, stepTime: number): void {
    if (event.drum) {
      this.hit(DRUMS[event.drum], out.dry, time, event.velocity);
      return;
    }
    if (!event.instrument) return;
    const instrument: Instrument = INSTRUMENTS[event.instrument];
    const seconds = event.length * stepTime * 0.92;
    for (const note of event.notes) this.tone(instrument, note, out, time, seconds, event.velocity);
  }
}
