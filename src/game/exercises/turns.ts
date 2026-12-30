import type { Action } from '../../engine/input';
import type { Cue, Exercise, ExerciseControls, Outcome } from './types';

/** Strokes in each repetition. */
const STROKES = 4;

/** One key and then the other, as legs do. Pressing the same one twice adds nothing. */
export class TurnsExercise implements Exercise {
  readonly total: number;
  private strokes = 0;
  /** Goes after the strokes, so that the body does not jump from one to the next. */
  private smooth = 0;
  private readonly keys: readonly [Action, Action];

  constructor(total: number, keys: readonly [Action, Action]) {
    this.total = total;
    this.keys = keys;
  }

  get done(): number {
    return Math.floor(this.strokes / STROKES);
  }

  get motion(): number {
    return (this.smooth / 2) % 1;
  }

  get progress(): number {
    return this.smooth / STROKES;
  }

  get cue(): Cue {
    return { kind: 'turns', keys: this.keys, next: this.strokes % 2, level: (this.strokes % STROKES) / STROKES };
  }

  update(dt: number, controls: ExerciseControls): Outcome {
    this.smooth += (this.strokes - this.smooth) * Math.min(1, dt * 13);
    if (this.done >= this.total || !controls.wasPressed(this.keys[this.strokes % 2])) return null;
    this.strokes += 1;
    return this.strokes % STROKES ? 'step' : 'rep';
  }
}
