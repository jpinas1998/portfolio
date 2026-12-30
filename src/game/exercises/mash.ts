import type { Action } from '../../engine/input';
import type { Cue, Exercise, ExerciseControls, Outcome } from './types';

/** Press fast: the effort fades if you stop. */
export class MashExercise implements Exercise {
  readonly total: number;
  done = 0;
  motion = 0;
  private level = 0;
  private readonly key: Action;

  constructor(total: number, key: Action = 'act') {
    this.total = total;
    this.key = key;
  }

  get cue(): Cue {
    return { kind: 'stroke', level: this.level };
  }

  get progress(): number {
    return this.done + this.level;
  }

  update(dt: number, controls: ExerciseControls): Outcome {
    let outcome: Outcome = null;
    if (controls.wasPressed(this.key)) {
      this.level += 0.3;
      outcome = 'step';
    }
    if (this.level >= 1) {
      this.level = 0;
      this.done += 1;
      outcome = 'rep';
    }
    this.level = Math.max(0, this.level - dt * 0.35);
    // The body goes after the effort instead of jumping to it.
    this.motion += (this.level - this.motion) * Math.min(1, dt * 14);
    return outcome;
  }
}
