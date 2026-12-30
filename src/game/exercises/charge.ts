import type { Action } from '../../engine/input';
import type { Cue, Exercise, ExerciseControls, Outcome } from './types';

interface ChargeOptions {
  total: number;
  key?: Action;
  /** Seconds to fill the gauge, and to finish the movement once it is let go. */
  fill?: number;
  lift?: number;
  /** Where the green ends in each repetition, if it moves. */
  tops?: readonly number[];
}

const TOP = 0.94;
const WIDTH = 0.28;
const NARROWING = 0.025;

/** Hold, and let go inside the zone. The zone narrows a bit with each repetition. */
export class ChargeExercise implements Exercise {
  readonly total: number;
  done = 0;
  motion = 0;
  private level = 0;
  private pulling = false;
  /** After holding for too long, the key has to be let go before trying again. */
  private armed = true;
  private lifting = 0;
  private readonly key: Action;
  private readonly fill: number;
  private readonly lift: number;
  private readonly tops: readonly number[];

  constructor({ total, key = 'act', fill = 0.75, lift = 0.36, tops = [] }: ChargeOptions) {
    this.total = total;
    this.key = key;
    this.fill = fill;
    this.lift = lift;
    this.tops = tops;
  }

  private get to(): number {
    return this.tops[Math.min(this.done, this.tops.length - 1)] ?? TOP;
  }

  private get from(): number {
    return this.to - WIDTH + this.done * NARROWING;
  }

  get cue(): Cue {
    return { kind: 'fill', level: this.level, from: this.from, to: this.to };
  }

  get progress(): number {
    return this.done;
  }

  update(dt: number, controls: ExerciseControls): Outcome {
    if (this.lifting > 0) {
      this.lifting = Math.max(0, this.lifting - dt);
      this.motion = 0.5 + (1 - this.lifting / this.lift) * 0.5;
      if (this.lifting === 0) this.motion = 0;
      return null;
    }
    const held = controls.isDown(this.key);
    // A pause takes the key away, and nobody let it go: that try is not worth anything.
    if (!held && !controls.wasReleased(this.key)) this.pulling = false;
    if (!held) this.armed = true;
    else if (this.armed) this.pulling = true;
    if (!this.pulling) {
      this.level = Math.max(0, this.level - dt * 2.5);
      this.motion = this.level * 0.5;
      return null;
    }
    this.level += dt / this.fill;
    this.motion = Math.min(1, this.level) * 0.5;
    const dropped = this.level > 1.12;
    if (!dropped && held) return null;

    this.pulling = false;
    this.armed = !dropped;
    const good = !dropped && this.level >= this.from && this.level <= this.to;
    this.level = 0;
    if (!good) return 'miss';
    this.done += 1;
    this.lifting = this.lift;
    // Already on its way: exactly a half is still holding it.
    this.motion = 0.51;
    return 'rep';
  }
}
