import type { Action } from '../engine/input';
import { seededRandom, type Random } from '../engine/random';
import type { Controls } from './entities/player';
import { Demo } from './exercises/demo';
import type { Control, ExerciseId } from './exercises/registry';
import { roundsOf, type Round } from './exercises/rounds';
import type { Exercise, ExerciseControls, Outcome } from './exercises/types';

/** After the last repetition, also of each round. */
const CELEBRATION = 0.5;
/** On arrival nothing is a mistake yet. */
const GRACE = 0.3;
/** Whoever is still pressing as fast as the last round asked for does not begin the next one: first, a rest. */
const PAUSE = 0.45;
/** Somebody who does nothing for so many seconds is shown the movement again. */
export const AGAIN = 6;
/** Any of them does the work of the main key of an exercise, unless it has one of its own. */
const MAIN: readonly Action[] = ['act', 'jump', 'down'];
/** The key that starts them already does something. In the others it only says that somebody is ready. */
const AT_ONCE: readonly Control[] = ['turns', 'series', 'mash', 'choose'];
const ALL: readonly Action[] = [...MAIN, 'left', 'right'];
/** Any key at all. */
export const anyPressed = (controls: Controls): boolean => ALL.some((action) => controls.wasPressed(action));
const HANDS_OFF: ExerciseControls = { wasPressed: () => false, wasReleased: () => false, isDown: () => false };

/** `alone`: it starts at once, for the home page. `learns`: first it is shown; `knows`: it only waits for the player. */
export type Trainee = 'alone' | 'learns' | 'knows';

interface Part {
  round: Round;
  exercise: Exercise;
  /** Another one just like it: what is shown is what will have to be done, same arrows and same order. */
  again(): Exercise;
}

/** The workout under way, if any: one round, or several. First somebody shows it, then it waits for the player and then it is theirs. */
export class Training {
  /** Until the player starts: neither the clock nor the bugs are in a hurry. */
  waiting = false;
  /** Somebody showing how it is done. */
  demo: Demo | null = null;
  /** Position of the round. */
  at = 0;
  /** Seconds since the arrival, or since the round came, and since the player started. */
  here = 0;
  age = 0;
  /** Seconds left of celebration after the last repetition. */
  celebrating = 0;
  private parts: readonly Part[] = [];
  private traineeOf: (id: ExerciseId) => Trainee = () => 'alone';
  /** Keys that were already down on arrival: they do not count until they are let go. */
  private stale = new Set<Action>();
  /** Seconds since the last demonstration, and since the last press. */
  private idle = 0;
  private quiet = 0;

  get round(): Round | null {
    return this.parts[this.at]?.round ?? null;
  }

  get id(): ExerciseId | null {
    return this.round?.id ?? null;
  }

  get exercise(): Exercise | null {
    return this.parts[this.at]?.exercise ?? null;
  }

  /** What there is to see: the one being shown or the one being done. */
  get shown(): Exercise | null {
    return this.demo?.exercise ?? this.exercise;
  }

  /** Repetitions of all its rounds. */
  get done(): number {
    return this.parts.reduce((sum, { exercise }) => sum + exercise.done, 0);
  }

  get total(): number {
    return this.parts.reduce((sum, { exercise }) => sum + exercise.total, 0);
  }

  /** The very last repetition is done: only the celebration is left. */
  get finishing(): boolean {
    return this.celebrating > 0 && this.at === this.parts.length - 1;
  }

  start(id: ExerciseId, random: Random, controls: Controls, traineeOf: (id: ExerciseId) => Trainee): void {
    this.parts = roundsOf(id).map((round) => {
      const seed = `${round.id}-${random()}`;
      const again = () => round.create(seededRandom(seed));
      return { round, exercise: again(), again };
    });
    this.traineeOf = traineeOf;
    this.begin(0, controls);
  }

  private begin(at: number, controls: Controls): void {
    this.at = at;
    const { round, again } = this.parts[at];
    const trainee = this.traineeOf(round.id);
    this.waiting = trainee !== 'alone';
    this.demo = trainee === 'learns' ? new Demo(round.id, again()) : null;
    this.idle = 0;
    this.here = 0;
    this.age = 0;
    this.celebrating = 0;
    this.stale = new Set(ALL.filter((action) => controls.isDown(action)));
  }

  stop(): void {
    this.parts = [];
    this.at = 0;
    this.waiting = false;
    this.demo = null;
    this.celebrating = 0;
  }

  /** The keys that were down on arrival and have been let go. */
  private forget(controls: Controls): void {
    for (const action of this.stale) if (!controls.isDown(action)) this.stale.delete(action);
  }

  private listen({ keys }: Round, controls: Controls): ExerciseControls {
    const spare = MAIN.filter((action) => !keys.includes(action));
    const any = (ask: (action: Action) => boolean) => (key: Action) =>
      [key, ...(MAIN.includes(key) ? spare : [])].some((action) => !this.stale.has(action) && ask(action));
    return {
      isDown: any((action) => controls.isDown(action)),
      wasReleased: any((action) => controls.wasReleased(action)),
      wasPressed: any((action) => this.age >= GRACE && controls.wasPressed(action)),
    };
  }

  /** Somebody is ready with a new press of any key, also if it came a bit early and it is still down. */
  private begins({ control }: Round, controls: Controls): boolean {
    if (this.at && this.quiet < PAUSE) for (const action of ALL) if (controls.wasPressed(action)) this.stale.add(action);
    if ((!this.at && this.here < GRACE) || !ALL.some((action) => !this.stale.has(action) && (controls.wasPressed(action) || controls.isDown(action)))) return false;
    this.waiting = false;
    this.demo = null;
    this.age = AT_ONCE.includes(control) ? GRACE : 0;
    return true;
  }

  /** Shows it once, and again to whoever does not know where to start. */
  private show({ round, again }: Part, dt: number): void {
    this.demo?.step(dt);
    if (this.demo?.over) this.demo = null;
    this.idle = this.demo ? 0 : this.idle + dt;
    if (this.idle >= AGAIN) this.demo = new Demo(round.id, again());
  }

  /** The last repetition is shown whole before going on. */
  private celebrate(dt: number, exercise: Exercise, controls: Controls): 'round' | 'done' | null {
    exercise.update(dt, HANDS_OFF);
    this.celebrating -= dt;
    if (this.celebrating > 0) return null;
    if (this.at < this.parts.length - 1) {
      this.begin(this.at + 1, controls);
      return 'round';
    }
    this.stop();
    return 'done';
  }

  /** `round`: another one begins. `effort`: progress inside a repetition. */
  step(dt: number, controls: Controls): Exclude<Outcome, 'step'> | 'effort' | 'round' | 'done' {
    const part = this.parts[this.at];
    if (!part) return null;
    const { round, exercise } = part;
    this.here += dt;
    const { waiting } = this;
    const ready = waiting && this.begins(round, controls);
    this.quiet = anyPressed(controls) ? 0 : this.quiet + dt;
    if (waiting && !ready) {
      this.forget(controls);
      this.show(part, dt);
      return null;
    }
    this.age += dt;
    if (this.celebrating > 0) return this.celebrate(dt, exercise, controls);
    this.forget(controls);
    const outcome = exercise.update(dt, this.listen(round, controls));
    if (exercise.done >= exercise.total) this.celebrating = CELEBRATION;
    // Nor the key that said that somebody was ready.
    if (outcome === 'miss' && (waiting || this.age < GRACE)) return null;
    return outcome === 'step' ? 'effort' : outcome;
  }
}
