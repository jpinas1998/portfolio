import { EFFECTS, GROUND_EFFECTS, SURFACE_PITCH, WOBBLE, type EffectId } from './effects';
import { INSTRUMENTS } from './instruments';
import { Mixer } from './mixer';
import { Sequencer } from './sequencer';
import { bringSong, bringSongs, scoreOf } from './songs';
import type { Intensity, SongId, SoundSettings } from './types';

export { songForTheme } from './songs';
export type { EffectId } from './effects';
export type { SongId, SoundSettings } from './types';

const TICK_MS = 50;
/** The same effect twice within this many seconds is heard as one, only louder. */
const REPEAT_GAP = 0.03;
const SAMPLE_GAP = 0.14;
/** How long the sound card stays awake after a sound while the music is stopped. */
const REST_MS = 1500;

type ContextClass = typeof AudioContext;

const contextClass = (): ContextClass | undefined =>
  (globalThis as { AudioContext?: ContextClass; webkitAudioContext?: ContextClass }).AudioContext ??
  (globalThis as { webkitAudioContext?: ContextClass }).webkitAudioContext;

interface Desk {
  context: AudioContext;
  mixer: Mixer;
  sequencer: Sequencer;
}

/** All the sound of the game. Until `unlock` is called from a gesture it only takes notes of what is wanted. */
export class GameAudio {
  readonly supported = contextClass() !== undefined;
  private settings: SoundSettings;
  private desk: Desk | null = null;
  private song: SongId | null = null;
  private intensity: Intensity = 0;
  private ducked = false;
  private suspended = false;
  private timer: ReturnType<typeof setInterval> | undefined;
  private rest: ReturnType<typeof setTimeout> | undefined;
  private readonly lastPlayed = new Map<EffectId | 'sample', number>();

  constructor(settings: SoundSettings) {
    this.settings = { ...settings };
    void bringSongs();
  }

  unlock(): void {
    if (!this.desk) {
      this.desk = this.open();
      this.playSong();
    }
    if (!this.settings.muted) this.wake();
    this.refresh();
  }

  private open(): Desk | null {
    const Context = contextClass();
    if (!Context) return null;
    try {
      const context = new Context({ latencyHint: 'interactive' });
      const mixer = new Mixer(context, this.settings);
      const sequencer = new Sequencer({ now: () => context.currentTime, openDeck: (score) => mixer.openDeck(score) });
      sequencer.setIntensity(this.intensity);
      if (this.ducked) mixer.duck(true);
      return { context, mixer, sequencer };
    } catch {
      // Some browsers have the class and still refuse to open it: the game goes on in silence.
      return null;
    }
  }

  private wake(): void {
    clearTimeout(this.rest);
    const context = this.desk?.context;
    if (context && context.state !== 'running') context.resume().catch(() => undefined);
  }

  /** While the music is stopped, the sound card goes to sleep shortly after the last effect. */
  private restSoon(): void {
    clearTimeout(this.rest);
    this.rest = setTimeout(() => this.desk?.context.suspend().catch(() => undefined), REST_MS);
  }

  /** Starts or stops writing notes, according to everything that has a say. */
  private refresh(): void {
    if (!this.desk) return;
    const { mixer, sequencer } = this.desk;
    const playing = !this.suspended && !this.settings.muted;
    if (!playing) this.restSoon();
    if (playing === sequencer.running) return;
    mixer.gate(playing);
    clearInterval(this.timer);
    if (playing) {
      sequencer.resume();
      this.timer = setInterval(() => sequencer.tick(), TICK_MS);
    } else {
      sequencer.pause();
    }
  }

  configure(settings: SoundSettings): void {
    const before = this.settings;
    this.settings = { ...settings };
    if (!this.desk) return;
    this.desk.mixer.setVolumes(settings);
    this.refresh();
    if (settings.muted) return;
    this.wake();
    if (this.suspended) this.restSoon();
    if (settings.effects !== before.effects) this.sample('effects');
    else if (settings.music !== before.music) this.sample('music');
  }

  /** Lets the visitor hear the volume they are choosing. */
  private sample(channel: 'music' | 'effects'): void {
    if (!this.desk || !this.claim('sample', SAMPLE_GAP)) return;
    const { mixer, context } = this.desk;
    const now = context.currentTime + 0.02;
    if (channel === 'effects') {
      mixer.synth.hit(EFFECTS.rep, mixer.effects, now, 1);
      return;
    }
    [69, 72, 76].forEach((note, index) =>
      mixer.synth.tone(INSTRUMENTS.chip, note, { dry: mixer.music }, now + index * 0.09, 0.08, 1),
    );
  }

  /** Whether enough time has gone by since the last one of its kind. */
  private claim(id: EffectId | 'sample', gap: number): boolean {
    const now = this.desk?.context.currentTime ?? 0;
    if (now - (this.lastPlayed.get(id) ?? -1) < gap) return false;
    this.lastPlayed.set(id, now);
    return true;
  }

  setSong(id: SongId | null): void {
    if (id === this.song) return;
    this.song = id;
    this.playSong();
  }

  /** If its file has not arrived yet, what was playing goes on until it does. */
  private playSong(): void {
    const { song, desk } = this;
    if (!desk) return;
    const score = song && scoreOf(song);
    if (score || !song) desk.sequencer.setSong(score);
    else void bringSong(song).then(() => this.song === song && this.playSong(), () => undefined);
  }

  setIntensity(level: Intensity): void {
    this.intensity = level;
    this.desk?.sequencer.setIntensity(level);
  }

  duck(on: boolean): void {
    if (on === this.ducked) return;
    this.ducked = on;
    this.desk?.mixer.duck(on);
  }

  suspend(): void {
    if (this.suspended) return;
    this.suspended = true;
    this.refresh();
  }

  resume(): void {
    if (!this.suspended) return;
    this.suspended = false;
    if (!this.settings.muted) this.wake();
    this.refresh();
  }

  /** Effects still sound with the music stopped: the pause menu has buttons too. */
  play(id: EffectId, options: { pitch?: number; surface?: string } = {}): void {
    if (!this.desk || this.settings.muted || !this.claim(id, REPEAT_GAP)) return;
    if (this.suspended) {
      this.wake();
      this.restSoon();
    }
    const { mixer, context } = this.desk;
    const ground = GROUND_EFFECTS.has(id) ? (SURFACE_PITCH[options.surface ?? ''] ?? 0) : 0;
    const chance = (Math.random() - 0.5) * (WOBBLE[id] ?? 0);
    const semitones = (options.pitch ?? 0) + ground + chance;
    mixer.synth.hit(EFFECTS[id], mixer.effects, context.currentTime + 0.002, 1, 2 ** (semitones / 12));
  }

  debug(): { created: boolean; state: string; scheduled: number; peak: number; song: SongId | null; muted: boolean } {
    return {
      created: this.desk !== null,
      state: this.desk?.context.state ?? 'none',
      scheduled: this.desk?.sequencer.scheduled ?? 0,
      peak: this.desk?.mixer.peak() ?? 0,
      song: this.song,
      muted: this.settings.muted,
    };
  }

  dispose(): void {
    clearInterval(this.timer);
    clearTimeout(this.rest);
    this.desk?.sequencer.stop();
    this.desk?.context.close().catch(() => undefined);
    this.desk = null;
  }
}
