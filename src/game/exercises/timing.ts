import type { Action } from '../../engine/input';
import type { Cue, Exercise, ExerciseControls, Outcome, Zone } from './types';

interface TimingOptions {
  total: number;
  key?: Action;
  /** Seconds of the first turn; each repetition is a bit faster. */
  turn?: number;
  /** When to press in each turn. Twice the same zone is two presses in it. */
  zones?: readonly Zone[];
  /** Counts in with this many beats, for movements that a group does together. */
  beats?: number;
  /** The body waits in the green for the press, instead of going on without it. */
  waits?: boolean;
}

const ONCE: readonly Zone[] = [[0.68, 0.92]];

/** Press when the mark is in the green, as when the rope goes under the feet. */
export class TimingExercise implements Exercise {
  readonly total: number;
  done = 0;
  motion = 0;
  private position = 0;
  private hits = 0;
  /** This turn is over: it counted, or it was missed. */
  private answered = false;
  private readonly key: Action;
  private readonly turn: number;
  private readonly zones: readonly Zone[];
  private readonly beats: number;
  private readonly waits: boolean;

  constructor({ total, key = 'act', turn = 0.82, zones = ONCE, beats = 0, waits = false }: TimingOptions) {
    this.total = total;
    this.key = key;
    this.turn = turn;
    this.zones = zones;
    this.beats = beats;
    this.waits = waits;
  }

  private get zone(): Zone {
    return this.zones[Math.min(this.hits, this.zones.length - 1)];
  }

  get cue(): Cue {
    const [from, to] = this.zone;
    return { kind: 'track', position: this.position, from, to, zones: this.zones, hits: this.hits, beats: this.beats };
  }

  get progress(): number {
    return this.done;
  }

  private press(): Outcome {
    const [from, to] = this.zone;
    if (this.position < from || this.position > to) {
      this.answered = true;
      return 'miss';
    }
    this.hits += 1;
    if (this.hits < this.zones.length) return 'step';
    this.answered = true;
    this.done += 1;
    return 'rep';
  }

  update(dt: number, controls: ExerciseControls): Outcome {
    const before = this.position;
    this.position += dt / (this.turn - this.done * 0.04);
    const [from, to] = this.zone;
    let outcome: Outcome = null;
    if (controls.wasPressed(this.key) && !this.answered) outcome = this.press();
    // Halfway through a double one, stopping is a mistake; not having started is only a turn lost.
    else if (this.hits && !this.answered && this.position > to) {
      this.answered = true;
      outcome = 'miss';
    }
    const beat = (at: number) => Math.floor((at / from) * this.beats);
    if (this.position < from && beat(this.position) > beat(before)) outcome ??= 'step';
    const complete = this.hits === this.zones.length;
    this.motion = this.waits && !complete ? Math.min(this.position, this.zone[0]) : this.position % 1;
    if (this.position >= 1) {
      this.position -= 1;
      this.hits = 0;
      this.answered = false;
      outcome ??= 'step';
    }
    return outcome;
  }
}
