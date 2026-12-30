import type { Input } from '../../engine/input';
import { moveBody, type Body, type Solid } from '../../engine/physics';

export const MOVE = {
  run: 150,
  accelerate: 1100,
  brake: 1500,
  airControl: 820,
  jump: 335,
  rise: 1150,
  fall: 1450,
  maxFall: 430,
  /** Letting go early leaves this much upward speed. */
  shortHop: 110,
  /** Seconds to still jump after leaving an edge, and to remember a jump pressed before landing. */
  coyote: 0.1,
  buffer: 0.12,
} as const;

export type PlayerEvent = 'jump' | 'land' | 'bump';
export type Controls = Pick<Input, 'isDown' | 'wasPressed' | 'wasReleased' | 'direction'>;

export interface Player extends Body {
  facing: -1 | 1;
  coyote: number;
  buffered: number;
  jumping: boolean;
  /** Seconds left without control after a hit, and without taking another. */
  stunned: number;
  safe: number;
}

export const createPlayer = (x: number): Player => ({
  x,
  y: 0,
  w: 12,
  h: 34,
  vx: 0,
  vy: 0,
  ground: null,
  bumped: null,
  facing: 1,
  coyote: 0,
  buffered: 0,
  jumping: false,
  stunned: 0,
  safe: 0,
});

const approach = (value: number, target: number, step: number): number =>
  value < target ? Math.min(target, value + step) : Math.max(target, value - step);

/** One physics step. It touches nothing but the player, so tests can run it as is. */
export function stepPlayer(player: Player, controls: Controls, solids: readonly Solid[], dt: number): PlayerEvent[] {
  const events: PlayerEvent[] = [];
  const wasGrounded = player.ground !== null;

  player.safe = Math.max(0, player.safe - dt);
  player.stunned = Math.max(0, player.stunned - dt);
  const free = player.stunned === 0;

  const direction = free ? controls.direction : 0;
  if (direction) player.facing = direction;
  const rate = !wasGrounded ? MOVE.airControl : direction && direction * player.vx >= 0 ? MOVE.accelerate : MOVE.brake;
  if (free) player.vx = approach(player.vx, direction * MOVE.run, rate * dt);

  player.coyote = wasGrounded ? MOVE.coyote : Math.max(0, player.coyote - dt);
  player.buffered = free && controls.wasPressed('jump') ? MOVE.buffer : Math.max(0, player.buffered - dt);
  if (player.buffered > 0 && free && player.coyote > 0) {
    player.vy = -MOVE.jump;
    player.ground = null;
    player.coyote = 0;
    player.buffered = 0;
    player.jumping = true;
    events.push('jump');
  }
  if (player.jumping && !controls.isDown('jump') && player.vy < -MOVE.shortHop) player.vy = -MOVE.shortHop;
  if (player.vy >= 0) player.jumping = false;

  const gravity = player.vy < 0 ? MOVE.rise : MOVE.fall;
  player.vy = Math.min(MOVE.maxFall, player.vy + gravity * dt);
  moveBody(player, solids, dt);
  if (player.bumped) events.push('bump');
  // The cast undoes a narrowing: `moveBody` has just set it.
  if ((player.ground as Solid | null) && !wasGrounded) events.push('land');
  return events;
}

/** A stumble: it costs a moment and nothing else. */
export function hurtPlayer(player: Player, fromX: number): boolean {
  if (player.safe > 0) return false;
  Object.assign(player, { vx: player.x < fromX ? -60 : 60, vy: -120, ground: null, jumping: false, stunned: 0.3, safe: 1.2 });
  return true;
}

/** Thrown up after landing on something. */
export function bouncePlayer(player: Player, speed: number): void {
  Object.assign(player, { vy: -speed, ground: null });
}
