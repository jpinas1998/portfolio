import type { Chapter } from '../../content/types';
import type { Solid } from '../../engine/physics';
import type { Stop } from '../circuit';
import { createBug, createFlaky, createLegacy, type Enemy } from '../entities/enemies';
import { exerciseOf } from '../exercises/registry';
import type { Cast } from './encounters';

export type Look = 'floor' | 'crate';

/** A solid and what it looks like. */
export interface Block extends Solid {
  look: Look;
}

/** It throws whoever steps on it over what comes next. */
export interface Spring {
  x: number;
  /** Seconds since it was last stepped on. */
  age: number;
}

/** A stretch to run and, at its end, the place to train. */
export interface Spot {
  stop: Stop;
  /** Where the run starts and where the exercise is done. */
  from: number;
  x: number;
  /** The project, and the shutter that closes the way until the exercise is done. */
  propX: number;
  barrier: number;
}

export interface Level {
  chapter: Chapter;
  width: number;
  blocks: Block[];
  enemies: Enemy[];
  springs: Spring[];
  spots: Spot[];
  /** Mystery crate, only in the last chapter. */
  crate: Block | null;
}

/** Two seconds at a run, and the very first one, which is only there to learn how to move. */
const RUN = 270;
const OPENING = 110;
const START = 30;
const PROP = 46;
const BARRIER = 78;
export const BEYOND = 12;
const CRATE = 22;
/** The giant falls just before the place to train. */
const TRIPS = 50;
/** Room to run to the next chapter, and something to see beyond it even on the widest screen. */
const ENDING = 1300;

/** Puts one of the cast in its place. */
function place(level: Level, { from, x: end }: Spot, [who, offset, wait]: Cast): void {
  const { enemies, springs, blocks, spots } = level;
  const at = spots.length;
  const x = from + offset;
  if (who === 'flaky') enemies.push(createFlaky(at, x, wait));
  else if (who === 'legacy') enemies.push(createLegacy(at, x));
  else if (who === 'spring') springs.push({ x, age: Infinity });
  else if (who === 'crate') {
    // Low enough for an ordinary jump from the floor.
    level.crate = { look: 'crate', x: x - CRATE / 2, y: -92, w: CRATE, h: CRATE };
    blocks.push(level.crate);
  } else enemies.push({ ...createBug(at, who, x, wait), to: end - TRIPS });
}

export function buildLevel(stops: readonly Stop[]): Level {
  const level: Level = { chapter: stops[0].chapter, width: 0, blocks: [], enemies: [], springs: [], spots: [], crate: null };
  let from = START;
  for (const stop of stops) {
    const { room = 0 } = exerciseOf(stop.exercise);
    const x = from + (stop.encounter ? RUN : OPENING);
    const spot: Spot = { stop, from, x, propX: x + room + PROP, barrier: x + room + BARRIER };
    for (const cast of stop.encounter ?? []) place(level, spot, cast);
    level.spots.push(spot);
    from = spot.barrier + BEYOND;
  }
  level.width = from + ENDING;
  level.blocks.unshift({ look: 'floor', x: -400, y: 0, w: level.width + 800, h: 200 });
  return level;
}
