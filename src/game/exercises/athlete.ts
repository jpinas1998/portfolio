import type { Action } from '../../engine/input';
import { exerciseOf, type ExerciseId } from './registry';
import type { Exercise } from './types';

/** Does any workout by looking at its cue, at a human pace and without a mistake. The home scene trains with it. */
export class Athlete {
  private clock = 0;
  private beat = -1;
  private key: Action = 'act';
  private readonly pace: number;

  /** `pace`: below 1 it presses more slowly, except where the movement itself sets the time. */
  constructor(pace = 1) {
    this.pace = pace;
  }

  /** Down and up again, so many times a second. The finger does not change key until it is up. */
  private tap(rate: number, key: Action): Action[] {
    const at = this.clock * rate;
    if (Math.floor(at) !== this.beat) {
      this.beat = Math.floor(at);
      this.key = key;
    }
    return at % 1 < 0.5 ? [this.key] : [];
  }

  actions(id: ExerciseId, exercise: Exercise, dt: number): Action[] {
    this.clock += dt;
    const { cue } = exercise;
    const { pace } = this;
    const [key] = exerciseOf(id).keys;
    if (exercise.done >= exercise.total) return [];
    if (cue.kind === 'track') return cue.position > cue.from + 0.04 && cue.position < cue.to - 0.03 ? this.tap(8, key) : [];
    if (cue.kind === 'fill') return cue.level < (cue.from + cue.to) / 2 ? [key] : [];
    if (cue.kind === 'stroke') return this.tap(6 * Math.max(0.75, pace), key);
    if (cue.kind === 'balance') return Math.abs(cue.value) < 0.12 ? [] : [cue.value > 0 ? 'left' : 'right'];
    if (cue.kind === 'choose') return this.tap(2.2 * pace, cue.answer ? 'right' : 'left');
    if (cue.kind === 'turns') return this.tap(5.5 * pace, cue.keys[cue.next]);
    // With the series finished, it waits for the next one.
    return cue.entered < cue.moves.length ? this.tap(3.4 * pace, cue.moves[cue.entered]) : [];
  }
}
