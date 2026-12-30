import { describe, expect, it } from 'vitest';
import { Input } from '../../engine/input';
import { STEP } from '../../engine/loop';
import type { Solid } from '../../engine/physics';
import { createBug, createFlaky, createLegacy, isHidden, meetEnemy, stepEnemy, type Enemy, type Gait } from './enemies';
import { createPlayer, hurtPlayer, MOVE, stepPlayer, type Player } from './player';

const floor: Solid = { x: -500, y: 0, w: 500, h: 50 };

/** Runs for some seconds and returns the highest point reached. */
function run(player: Player, input: Input, seconds: number, solids: Solid[] = [floor]): number {
  let top = player.y;
  for (let time = 0; time < seconds - STEP / 2; time += STEP) {
    stepPlayer(player, input, solids, STEP);
    input.endStep();
    top = Math.min(top, player.y);
  }
  return top;
}

function standing(x = -100): Player {
  const player = createPlayer(x);
  run(player, new Input(), 0.1);
  return player;
}

describe('player', () => {
  it('still jumps 0.1 s after leaving an edge, and not much later', () => {
    const late = (wait: number) => {
      const player = standing(-8);
      const input = new Input();
      input.press('right');
      while (player.ground) run(player, input, STEP);
      run(player, input, wait);
      input.press('jump');
      run(player, input, STEP);
      return player.vy < 0;
    };
    expect(late(0.08)).toBe(true);
    expect(late(0.2)).toBe(false);
  });

  it('remembers a jump pressed 0.12 s before landing', () => {
    const early = (height: number) => {
      const player = createPlayer(-100);
      player.y = -height;
      player.vy = 200;
      const input = new Input();
      input.press('jump');
      return run(player, input, 0.35);
    };
    expect(early(18)).toBeLessThan(-40);
    expect(early(60)).toBe(-60);
  });

  it('jumps less when the key is let go early', () => {
    const jump = (held: number) => {
      const player = standing();
      const input = new Input();
      input.press('jump');
      const rising = run(player, input, held);
      input.release('jump');
      return Math.min(rising, run(player, input, 0.6));
    };
    expect(jump(0.5)).toBeLessThan(-44);
    expect(jump(0.05)).toBeGreaterThan(-26);
  });

  it('stumbles for 0.3 s after a hit, and does not take another one right away (D-13)', () => {
    const player = standing();
    const input = new Input();
    input.press('right');
    run(player, input, 0.3);
    expect(hurtPlayer(player, player.x + 10)).toBe(true);
    expect(hurtPlayer(player, player.x + 10)).toBe(false);
    run(player, input, 0.28);
    expect(player.vx).toBeLessThan(0);
    run(player, input, 0.4);
    expect(player.vx).toBe(MOVE.run);
  });
});

describe('enemies', () => {
  const falling = (x: number, y: number) => Object.assign(createPlayer(x), { y, vy: 200 });
  const GAITS: readonly Gait[] = ['walk', 'hop', 'roll', 'fly', 'drop', 'chase'];
  /** What one does while the character is somewhere else, or runs. */
  const watch = (enemy: Enemy, seconds: number, player = createPlayer(500), speed = 0) => {
    const seen: Enemy[] = [];
    for (let time = 0; time < seconds && enemy.alive; time += STEP) {
      player.x += speed * STEP;
      stepEnemy(enemy, player, STEP);
      seen.push({ ...enemy });
    }
    return seen;
  };

  it('squashes a bug from above and gets hurt from the side', () => {
    const bug = createBug(0, 'walk', 50);
    expect(meetEnemy(falling(50, -8), bug)).toBe('stomp');
    expect(meetEnemy(Object.assign(createPlayer(42), { vy: 0 }), bug)).toBe('hurt');
  });

  it.each(GAITS)('%s: gets about in its own way, always over the floor and within reach of a jump', (gait) => {
    const seen = watch({ ...createBug(0, gait, 200), ...(gait === 'chase' && { to: 400 }) }, 1.6).filter((enemy) => !isHidden(enemy));
    const [xs, ys] = [seen.map(({ x }) => x), seen.map(({ y }) => y)];
    expect(Math.max(...xs) - Math.min(...xs) + Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(15);
    expect(Math.max(...ys)).toBeLessThanOrEqual(0);
    expect(Math.max(...ys)).toBeGreaterThan(-20);
  });

  it('leaves room to run under the one that flies, some of the time', () => {
    const free = watch(createBug(0, 'fly', 200), 3).filter(({ y }) => y < -34);
    expect(free.length * STEP).toBeGreaterThan(0.5);
  });

  it('is not there until it falls from the sky', () => {
    const bug = createBug(0, 'drop', 50, 0.5);
    watch(bug, 0.4);
    expect(isHidden(bug)).toBe(true);
    expect(meetEnemy(Object.assign(createPlayer(50), { y: bug.y }), bug)).toBeNull();
    watch(bug, 1);
    expect(isHidden(bug)).toBe(false);
    expect(bug.y).toBe(0);
  });

  it('never lets the giant catch somebody who keeps on running, but it does catch whoever stops', () => {
    const chase = (speed: number) => {
      const giant = { ...createBug(0, 'chase', 0), to: 230 };
      const player = createPlayer(0);
      const seen = watch(giant, 4, player, 0);
      if (!speed) return seen.some((enemy) => meetEnemy(player, enemy) === 'hurt');
      const runner = createPlayer(0);
      const other = { ...createBug(0, 'chase', 0), to: 230 };
      let caught = false;
      for (let time = 0; time < 1.8; time += STEP) {
        runner.x += speed * STEP;
        stepEnemy(other, runner, STEP);
        caught ||= meetEnemy(runner, other) !== null;
      }
      expect(other.x).toBeGreaterThan(runner.x - 90);
      return caught;
    };
    expect(chase(MOVE.run)).toBe(false);
    expect(chase(0)).toBe(true);
  });

  it('has the giant trip over at the end', () => {
    const giant = { ...createBug(0, 'chase', 0), to: 100 };
    let event: string | null = null;
    while (giant.alive) event = stepEnemy(giant, createPlayer(150), STEP);
    expect(event).toBe('trip');
  });

  it('only touches a flaky test while it looks solid', () => {
    const flaky = createFlaky(0, 50);
    expect(meetEnemy(falling(50, -14), flaky)).toBe('stomp');
    while (flaky.solid) stepEnemy(flaky, createPlayer(500), STEP);
    expect(meetEnemy(falling(flaky.x, flaky.y - 10), flaky)).toBeNull();
    expect(meetEnemy(createPlayer(flaky.x), flaky)).toBeNull();
  });

  it('drops a legacy block on whoever stays under it, and lets a runner through', () => {
    const hit = (speed: number) => {
      const legacy = createLegacy(0, 0);
      const player = createPlayer(-30);
      for (let time = 0; time < 1.2; time += STEP) {
        player.x = speed ? player.x + speed * STEP : 0;
        stepEnemy(legacy, player, STEP);
        if (meetEnemy(player, legacy) === 'hurt') return true;
      }
      return false;
    };
    expect(hit(0)).toBe(true);
    expect(hit(MOVE.run)).toBe(false);
  });
});
