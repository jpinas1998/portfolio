import { Input, type Action } from '../../engine/input';
import { Athlete } from './athlete';
import type { ExerciseId } from './registry';
import type { Exercise } from './types';

/** Slower than somebody who already knows it: every key has to be seen going down. */
const PACE = 0.5;
/** Seconds to look at it before the first key. */
const LOOK = 0.45;
/** Seconds to see how it ended, without a glimpse of what comes next, and how long the last key stays down. */
const REST = 0.32;
const LAST = 0.2;

/** Shows how a movement is done: its first repetition, once, with the keys that it takes. */
export class Demo {
  readonly exercise: Exercise;
  /** What it is pressing right now. */
  pressed: readonly Action[] = [];
  over = false;
  private readonly id: ExerciseId;
  private readonly input = new Input();
  private readonly athlete = new Athlete(PACE);
  private look = LOOK;
  private rest = REST;

  constructor(id: ExerciseId, exercise: Exercise) {
    this.id = id;
    this.exercise = exercise;
  }

  step(dt: number): void {
    const { input, exercise } = this;
    this.look -= dt;
    if (this.look > 0) return;
    if (!exercise.done) this.pressed = this.athlete.actions(this.id, exercise, dt);
    else if (this.rest < REST - LAST) this.pressed = [];
    input.hold(this.pressed);
    exercise.update(dt, input);
    input.endStep();
    if (exercise.done) this.rest -= dt;
    this.over = this.rest <= 0;
  }
}
