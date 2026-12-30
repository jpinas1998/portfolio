import type { Random } from '../../engine/random';
import type { Action } from '../../engine/input';
import type { Cue, Exercise, ExerciseControls, Outcome } from './types';

const SIDES: readonly Action[] = ['left', 'right'];
const MOVES: readonly Action[] = [...SIDES, 'jump'];
const HOP_TIME = 0.34;
/** A step towards the side of each arrow, and back. */
const STEP = { pixels: 9, time: 0.3 } as const;

interface SequenceOptions {
  /** Arrows before the jump that ends each repetition. */
  steps: readonly number[];
  /** The rest of them hide with the first one that is pressed. */
  memory?: boolean;
}

/** A few steps and a jump, in the order of the arrows. A mistake starts the same series again. */
export class SequenceExercise implements Exercise {
  readonly total: number;
  done = 0;
  private readonly steps: readonly number[];
  private readonly memory: boolean;
  private readonly random: Random;
  private moves: Action[] = [];
  private entered = 0;
  private hop = 0;
  /** The side of the last step, and how much of it is left: from 1 to 0. */
  side = 0;
  stride = 0;

  constructor({ steps, memory = false }: SequenceOptions, random: Random) {
    this.total = steps.length;
    this.steps = steps;
    this.memory = memory;
    this.random = random;
    this.next();
  }

  get cue(): Cue {
    return { kind: 'moves', moves: this.moves, entered: this.entered, hidden: this.memory && this.entered > 0 };
  }

  get motion(): number {
    return this.hop > 0 ? 1 - this.hop : 0;
  }

  get progress(): number {
    return this.done - this.hop;
  }

  get aside(): number {
    return Math.sin(this.stride * Math.PI) * this.side * STEP.pixels;
  }

  private next(): void {
    const steps = Array.from({ length: this.steps[this.done] }, () => SIDES[Math.floor(this.random() * SIDES.length)]);
    this.moves = [...steps, 'jump'];
    this.entered = 0;
  }

  update(dt: number, controls: ExerciseControls): Outcome {
    this.stride = Math.max(0, this.stride - dt / STEP.time);
    const hopping = this.hop > 0;
    this.hop = Math.max(0, this.hop - dt / HOP_TIME);
    // The series just finished stays in sight, whole, until the feet are back on the floor.
    if (hopping && !this.hop && this.done < this.total) this.next();
    const move = MOVES.find((candidate) => controls.wasPressed(candidate));
    if (!move || this.hop || this.done >= this.total) return null;
    if (move !== this.moves[this.entered]) {
      this.entered = 0;
      return 'miss';
    }
    this.entered += 1;
    if (this.entered < this.moves.length) {
      this.side = move === 'left' ? -1 : 1;
      this.stride = 1;
      return 'step';
    }
    this.done += 1;
    this.hop = 1;
    return 'rep';
  }
}
