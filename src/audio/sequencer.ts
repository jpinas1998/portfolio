import type { Intensity, Score, ScoreEvent } from './types';

/** The two halves of a song: when it changes, the tune goes first and the beat stays to join them. */
export type Part = 'tune' | 'drums';

/** Where a song plays. Every fade starts from wherever the volume is by then. */
export interface Deck {
  play(event: ScoreEvent, time: number, stepTime: number): void;
  fade(part: Part, to: number, at: number, seconds: number): void;
  /** What only joins in from some intensity on. */
  layer(level: Intensity, to: number, at: number, seconds: number): void;
  close(): void;
}

export interface Stage {
  /** Clock of the sound card, in seconds. */
  now(): number;
  openDeck(score: Score): Deck;
}

/** Seconds written in advance. It has to outlast any hiccup of the page. */
export const LOOKAHEAD = 0.24;
const START = 0.05;
const FADE_IN = 0.4;
/** From one song to another, as a DJ does: seconds that each part takes to go and to come, and when the drums change hands. */
export const TUNE_OUT = 1.4;
const TUNE_IN = 0.6;
export const DRUMS_STAY = 1;
const DRUMS_CROSS = 0.9;
/** Sixteenths that the speed takes to go from one song to the other: a whole bar. */
const GLIDE = 16;
/** What joins in or leaves with the intensity never does it at once. */
export const LAYER_IN = 0.9;
export const LAYER_OUT = 1.6;

interface Track {
  score: Score;
  deck: Deck;
  /** Sixteenth of the common count where it comes in, and what its own is ahead of it. */
  from: number;
  offset: number;
  /** Nothing is written from here on. */
  until: number;
}

/** Off-beats come late when a song swings; the sixteenths around them go halfway. */
const SWING = [0, 0.5, 1, 0.5];

/**
 * Writes notes slightly ahead of the sound clock, so the beat never depends on how busy the page is.
 * There is a single count, whatever plays: two songs at a time always go in step.
 */
export class Sequencer {
  /** Notes written so far. */
  scheduled = 0;
  running = false;
  private readonly stage: Stage;
  private tracks: Track[] = [];
  /** Next sixteenth to write, when it sounds and how long it lasts. */
  private step = 0;
  private time = 0;
  private stepTime = 0;
  private glide = { left: 0, ratio: 1 };
  private level: Intensity = 0;
  /** Until when each layer is written: one that leaves keeps on playing while it fades. */
  private readonly open = [Infinity, 0, 0];

  constructor(stage: Stage) {
    this.stage = stage;
  }

  /** Changes the song without stopping the beat; `null` fades out to silence. */
  setSong(score: Score | null): void {
    const now = this.stage.now();
    const last = this.running && this.tracks.find(({ until }) => until === Infinity);
    if (last && score) return this.handOver(last, score);
    if (last) {
      last.until = now + TUNE_OUT;
      for (const part of ['tune', 'drums'] as const) last.deck.fade(part, 0, now, TUNE_OUT);
      return;
    }
    for (const { deck } of this.tracks) deck.close();
    this.tracks = [];
    if (!score) return;
    Object.assign(this, { step: 0, time: now + START, stepTime: score.stepTime, glide: { left: 0, ratio: 1 } });
    this.enter(score, 0, 0, now + START, FADE_IN, now + START, FADE_IN);
  }

  private enter(score: Score, from: number, offset: number, at: number, seconds: number, drumsAt: number, drums: number): void {
    const deck = this.stage.openDeck(score);
    this.open.forEach((until, level) => level && deck.layer(level as Intensity, until === Infinity ? 1 : 0, this.stage.now(), 0));
    deck.fade('tune', 1, at, seconds);
    deck.fade('drums', 1, drumsAt, drums);
    this.tracks.push({ score, deck, from, offset, until: Infinity });
  }

  /** The next song comes in on the beat and at the same place of the bar, and the speed slides from one to the other. */
  private handOver(last: Track, score: Score): void {
    const wait = (4 - (this.step % 4)) % 4;
    const from = this.step + wait;
    const beat = this.time + wait * this.stepTime;
    const cross = beat + DRUMS_STAY;
    last.until = cross + DRUMS_CROSS;
    last.deck.fade('tune', 0, beat, TUNE_OUT);
    last.deck.fade('drums', 0, cross, DRUMS_CROSS);
    this.enter(score, from, ((from + last.offset) % 16) - from, beat, TUNE_IN, cross - DRUMS_CROSS / 2, DRUMS_CROSS);
    this.glide = { left: GLIDE, ratio: (score.stepTime / this.stepTime) ** (1 / GLIDE) };
  }

  setIntensity(level: Intensity): void {
    if (level === this.level) return;
    this.level = level;
    const now = this.stage.now();
    for (const layer of [1, 2] as const) {
      const on = layer <= level;
      if (on === (this.open[layer] === Infinity)) continue;
      this.open[layer] = on ? Infinity : now + LAYER_OUT;
      for (const { deck } of this.tracks) deck.layer(layer, on ? 1 : 0, now, on ? LAYER_IN : LAYER_OUT);
    }
  }

  pause(): void {
    if (!this.running) return;
    this.running = false;
    const now = this.stage.now();
    this.tracks = this.tracks.filter(({ until, deck }) => {
      if (until !== Infinity) deck.close();
      return until === Infinity;
    });
    // Notes already written are cut by the gate: go back to the first one nobody will hear.
    while (this.step > 0 && this.time - this.stepTime > now) {
      this.step -= 1;
      this.time -= this.stepTime;
    }
  }

  resume(): void {
    if (this.running) return;
    this.running = true;
    this.time = Math.max(this.stage.now() + START, this.time);
    this.tick();
  }

  tick(): void {
    if (!this.running) return;
    const now = this.stage.now();
    this.write(now);
    this.tracks = this.tracks.filter(({ until, deck }) => {
      if (until > now) return true;
      deck.close();
      return false;
    });
  }

  stop(): void {
    this.running = false;
    for (const { deck } of this.tracks) deck.close();
    this.tracks = [];
  }

  private write(now: number): void {
    if (!this.tracks.length) return;
    while (this.time < now + LOOKAHEAD) {
      // A step whose moment has gone by is skipped: playing it late would trip the beat.
      if (this.time >= now) for (const track of this.tracks) this.play(track);
      this.step += 1;
      this.time += this.stepTime;
      if (this.glide.left <= 0) continue;
      this.glide.left -= 1;
      this.stepTime *= this.glide.ratio;
    }
  }

  private play({ score, deck, from, offset, until }: Track): void {
    const { step, time, stepTime } = this;
    if (step < from || time >= until) return;
    const late = SWING[step % 4] * score.swing * stepTime;
    for (const event of score.steps[(step + offset) % score.steps.length]) {
      if (time >= this.open[event.level]) continue;
      deck.play(event, time + late, stepTime);
      this.scheduled += 1;
    }
  }
}
