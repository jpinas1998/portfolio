import { MOVE } from './entities/player';
import type { ExerciseId, Stance } from './exercises/registry';
import { roundsOf } from './exercises/rounds';
import type { StopRun } from './save';

/** Seconds from one place to the next, and how many are kept: nobody needs to see a longer rest. */
const EVERY = 0.1;
const MOST = 600;
/** Seconds that it is still seen after it has finished. */
const GONE = 0.8;

/** What it takes to run a stop again: where the character was, and the clock at each repetition. */
export type Lap = Pick<StopRun, 'time' | 'path' | 'marks'>;

/** Writes down a run: `path` has a place for every tenth of a second, as x and height one after the other. */
export function writeDown({ time, path }: StopRun, x: number, y: number): void {
  while (path.length < MOST && (path.length / 2) * EVERY <= time) path.push(Math.round(x), Math.round(-y));
}

export interface GhostPose {
  /** From the start of the run. */
  x: number;
  y: number;
  /** Repetitions done, and how far it is into the one under way. */
  reps: number;
  motion: number;
  /** What the body does while it trains; without it, it runs. */
  stance: Stance | null;
  moving: boolean;
  /** From 1 to 0 once it has finished. */
  alpha: number;
}

/** The best time of a stop, done again: the same places and repetitions at the same time of the clock. */
export class Ghost {
  private readonly lap: Lap;
  /** A stance for each repetition: they are not all the same when there are rounds. */
  private readonly stances: readonly Stance[];

  constructor(lap: Lap, exercise: ExerciseId) {
    this.lap = lap;
    this.stances = roundsOf(exercise).flatMap(({ stance, create }) => Array<Stance>(create(Math.random).total).fill(stance));
  }

  at(time: number): GhostPose {
    const { path, marks, time: whole } = this.lap;
    const last = path.length / 2 - 1;
    const arrival = last * EVERY;
    const step = Math.min(last, time / EVERY);
    const from = Math.floor(step);
    const to = Math.min(last, from + 1);
    const between = (offset: number) => path[from * 2 + offset] + (path[to * 2 + offset] - path[from * 2 + offset]) * (step - from);
    const place = { x: between(0), y: 0 - between(1), reps: 0, motion: 0, stance: null, moving: path[from * 2] !== path[to * 2], alpha: 1 };
    if (time < arrival) return place;
    const reps = marks.filter((mark) => mark <= time).length;
    if (time >= whole) {
      const since = time - whole;
      return { ...place, reps, x: place.x + since * MOVE.run, moving: true, alpha: Math.max(0, 1 - since / GONE) };
    }
    const before = marks[reps - 1] ?? arrival;
    const next = marks[reps] ?? whole;
    return { ...place, reps, motion: Math.min(0.999, (time - before) / Math.max(EVERY, next - before)), stance: this.stances[Math.min(reps, this.stances.length - 1)] };
  }
}

/** With no path there is nothing to see. */
export const ghostOf = (lap: Lap | undefined, exercise: ExerciseId): Ghost | null => (lap?.path.length ? new Ghost(lap, exercise) : null);
