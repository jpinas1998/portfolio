import { touching } from '../../engine/physics';
import type { Player } from './player';

interface EnemyBase {
  x: number;
  y: number;
  w: number;
  h: number;
  facing: -1 | 1;
  /** Seconds since it appeared; it drives its animation. */
  age: number;
  alive: boolean;
  /** The run it lives in: it waits there until somebody gets to it. */
  at: number;
  /** Seconds since somebody got there. Below zero it is still to come. */
  time: number;
  homeX: number;
}

/** How a bug gets about. The one that chases is a giant. */
export type Gait = 'walk' | 'hop' | 'roll' | 'fly' | 'drop' | 'chase';

export interface Bug extends EnemyBase {
  kind: 'bug';
  gait: Gait;
  /** Where the giant trips over. */
  to: number;
}

/** A ghost that is only there part of the time, like the tests it is named after. */
export interface Flaky extends EnemyBase {
  kind: 'flaky';
  solid: boolean;
}

/** Hangs from above and drops on whoever walks underneath. */
export interface Legacy extends EnemyBase {
  kind: 'legacy';
  homeY: number;
  state: 'waiting' | 'warning' | 'falling' | 'resting' | 'rising';
  timer: number;
}

export type Enemy = Bug | Flaky | Legacy;

const FLAKY_SOLID = 2.4;
const FLAKY_CYCLE = 4.2;
const LEGACY = { warning: 0.45, resting: 1.1, gravity: 1500, rising: 46, reach: 20 } as const;
const DROP = { from: 200, gravity: 1400 } as const;
/** Seconds that one takes to fall. */
const FALL = Math.sqrt((2 * DROP.from) / DROP.gravity);
/** The giant catches up from far behind, but it never gets to somebody who keeps on running. */
const GIANT = { starts: 130, behind: 56, hurry: 240, pace: 140 } as const;

const base = (at: number, x: number, y: number, w: number, h: number, time = 0): EnemyBase => ({
  x, y, w, h, at, time, homeX: x, facing: -1, age: 0, alive: true,
});

/** `wait`: seconds that it stays put, or hidden, once somebody gets there. */
export const createBug = (at: number, gait: Gait, x: number, wait = 0): Bug =>
  gait === 'chase'
    ? { ...base(at, x - GIANT.starts, 0, 32, 24), kind: 'bug', gait, facing: 1, to: Infinity }
    : { ...base(at, x, gait === 'drop' ? -DROP.from : 0, 18, 12, -wait), kind: 'bug', gait, to: Infinity };

/** `offset`: where in its coming and going it is. */
export const createFlaky = (at: number, x: number, offset = 0): Flaky => ({ ...base(at, x, -4, 18, 18, offset), kind: 'flaky', solid: true });

export const createLegacy = (at: number, x: number, y = -84): Legacy => ({
  ...base(at, x, y, 26, 26),
  kind: 'legacy',
  homeY: y,
  state: 'waiting',
  timer: 0,
});

/** The ones that come from outside are not there until it is their turn. */
export const isHidden = (enemy: Enemy): boolean => enemy.kind === 'bug' && enemy.time <= 0 && (enemy.gait === 'drop' || enemy.gait === 'chase');

export type EnemyEvent = 'legacy-warning' | 'legacy-land' | 'trip' | null;

function stepLegacy(enemy: Legacy, player: Player, dt: number): EnemyEvent {
  enemy.timer += dt;
  const enter = (state: Legacy['state']) => {
    enemy.state = state;
    enemy.timer = 0;
  };
  if (enemy.state === 'waiting' && Math.abs(player.x - enemy.x) < LEGACY.reach && player.y > enemy.y) {
    enter('warning');
    return 'legacy-warning';
  }
  if (enemy.state === 'warning' && enemy.timer >= LEGACY.warning) enter('falling');
  if (enemy.state === 'falling') {
    enemy.y = Math.min(0, enemy.homeY + (LEGACY.gravity * enemy.timer * enemy.timer) / 2);
    if (enemy.y === 0) {
      enter('resting');
      return 'legacy-land';
    }
  }
  if (enemy.state === 'resting' && enemy.timer >= LEGACY.resting) enter('rising');
  if (enemy.state === 'rising') {
    enemy.y = Math.max(enemy.homeY, enemy.y - LEGACY.rising * dt);
    if (enemy.y === enemy.homeY) enter('waiting');
  }
  return null;
}

function stepGiant(bug: Bug, player: Player, dt: number): EnemyEvent {
  bug.x += (bug.x < player.x - GIANT.behind ? GIANT.hurry : GIANT.pace) * dt;
  if (bug.x < bug.to) return null;
  bug.alive = false;
  return 'trip';
}

/** Where a bug is depends only on the time: the same run always goes the same way. */
function stepBug(bug: Bug): void {
  const { gait, homeX, time } = bug;
  const t = Math.max(0, time);
  if (gait === 'walk') {
    bug.x = homeX - Math.sin(t * 1.8) * 16;
    bug.facing = Math.cos(t * 1.8) > 0 ? -1 : 1;
  } else if (gait === 'hop') {
    bug.x = homeX - t * 34;
    bug.y = -Math.abs(Math.sin(t * 5.2)) * 24;
  } else if (gait === 'roll') bug.x = homeX - t * 120;
  else if (gait === 'fly') {
    bug.x = homeX - t * 26;
    bug.y = -26 - Math.sin(time * 3.6) * 20;
  } else {
    bug.x = homeX - Math.max(0, t - FALL) * 26;
    bug.y = Math.min(0, -DROP.from + (DROP.gravity * t * t) / 2);
  }
}

export function stepEnemy(enemy: Enemy, player: Player, dt: number): EnemyEvent {
  enemy.age += dt;
  enemy.time += dt;
  if (enemy.kind === 'legacy') return stepLegacy(enemy, player, dt);
  if (enemy.kind === 'bug') {
    if (enemy.gait === 'chase') return stepGiant(enemy, player, dt);
    stepBug(enemy);
    return null;
  }
  const { time, homeX } = enemy;
  enemy.solid = time % FLAKY_CYCLE < FLAKY_SOLID;
  enemy.x = homeX + Math.sin(time * 1.1) * 26;
  enemy.y = -4 + Math.sin(time * 2.3) * 6;
  enemy.facing = Math.cos(time * 1.1) > 0 ? 1 : -1;
  return null;
}

/** What happens when they meet. A legacy block only hurts on its way down and cannot be stomped. */
export function meetEnemy(player: Player, enemy: Enemy): 'stomp' | 'hurt' | null {
  if (!enemy.alive || isHidden(enemy) || !touching(player, enemy)) return null;
  if (enemy.kind === 'flaky' && !enemy.solid) return null;
  if (enemy.kind === 'legacy') return enemy.state === 'falling' ? 'hurt' : null;
  const fromAbove = player.vy > 0 && player.y - enemy.h * 0.7 < enemy.y - enemy.h + 4;
  return fromAbove ? 'stomp' : 'hurt';
}
