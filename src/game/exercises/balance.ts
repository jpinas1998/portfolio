import { between, type Random } from '../../engine/random';
import type { Cue, Exercise, ExerciseControls, Outcome } from './types';

/** Seconds in the middle that make a repetition. */
const HOLD = 0.62;
const ZONE = 0.42;
const PUSH = 3.4;
/** Seconds on the floor after losing it. */
const FALLEN = 0.45;
/** Seconds without correcting it after which it no longer counts: it goes through the middle on its own too. */
const ALONE = 0.7;

/** It leans on its own, now to one side and now to the other: it only counts while it is in the middle. */
export class BalanceExercise implements Exercise {
  readonly total: number;
  private value = 0;
  private held = 0;
  private fallen = 0;
  private pull = 0;
  private change = 0;
  private walked = 0;
  private alone = Infinity;
  private readonly random: Random;

  constructor(total: number, random: Random) {
    this.total = total;
    this.random = random;
  }

  get done(): number {
    return Math.min(this.total, Math.floor(this.held / HOLD + 1e-6));
  }

  get cue(): Cue {
    return { kind: 'balance', value: this.value, zone: ZONE };
  }

  get motion(): number {
    return this.walked % 1;
  }

  get progress(): number {
    return Math.min(this.total, this.held / HOLD);
  }

  /** How far it leans, to draw it. */
  get lean(): number {
    return this.value;
  }

  update(dt: number, controls: ExerciseControls): Outcome {
    if (this.done >= this.total) return null;
    this.fallen = Math.max(0, this.fallen - dt);
    if (this.fallen) return null;
    this.change -= dt;
    if (this.change <= 0) {
      this.change = between(this.random, 0.5, 0.9);
      this.pull = (this.pull > 0 ? -1 : 1) * between(this.random, 0.9, 1.4);
    }
    const side = Number(controls.isDown('right')) - Number(controls.isDown('left'));
    this.alone = side ? 0 : this.alone + dt;
    this.value += (this.pull + this.value * 1.1 + side * PUSH) * dt;
    if (Math.abs(this.value) >= 1) {
      this.value = 0;
      this.fallen = FALLEN;
      this.alone = Infinity;
      return 'miss';
    }
    if (Math.abs(this.value) > ZONE || this.alone > ALONE) return null;
    const before = this.done;
    this.held += dt;
    this.walked += dt * 1.7;
    return this.done > before ? 'rep' : null;
  }
}
