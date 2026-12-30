import type { Copy } from '../../i18n/text';
import type { Cue, Exercise, ExerciseControls, Outcome } from './types';

export interface Choice {
  options: readonly [Copy, Copy];
  answer: 0 | 1;
}

/** Seconds that what was chosen takes to get where it goes, and to shake when it was not that one. */
const FLIGHT = 0.4;
const SHAKE = 0.35;

/** Two things and only one of them goes now: left or right. */
export class ChooseExercise implements Exercise {
  readonly total: number;
  readonly choices: readonly Choice[];
  done = 0;
  private flight = 0;
  private shake = 0;

  constructor(choices: readonly Choice[]) {
    this.choices = choices;
    this.total = choices.length;
  }

  /** The one on show: while it flies, still the one just chosen. */
  get at(): number {
    return Math.min(this.total - 1, this.flight > 0 ? this.done - 1 : this.done);
  }

  get cue(): Cue {
    return { kind: 'choose', ...this.choices[this.at], wrong: this.shake > 0 };
  }

  get motion(): number {
    return this.flight > 0 ? 1 - this.flight / FLIGHT : 0;
  }

  get progress(): number {
    return this.done;
  }

  update(dt: number, controls: ExerciseControls): Outcome {
    this.flight = Math.max(0, this.flight - dt);
    this.shake = Math.max(0, this.shake - dt);
    if (this.done >= this.total || this.flight || this.shake) return null;
    const chosen = controls.wasPressed('left') ? 0 : controls.wasPressed('right') ? 1 : null;
    if (chosen === null) return null;
    if (chosen !== this.choices[this.done].answer) {
      this.shake = SHAKE;
      return 'miss';
    }
    this.done += 1;
    this.flight = FLIGHT;
    return 'rep';
  }
}
