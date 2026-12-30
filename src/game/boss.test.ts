import { describe, expect, it } from 'vitest';
import { levels } from '../content';
import { Input, type Action } from '../engine/input';
import { STEP } from '../engine/loop';
import { runner } from '../testing/bot';
import { buildCircuit } from './circuit';
import type { GameEvent } from './events';
import { exerciseOf } from './exercises/registry';
import { repsOf, roundAt, roundsOf } from './exercises/rounds';
import { emptyRun } from './save';
import { World } from './world';

const stop = buildCircuit(levels).find(({ exercise }) => exercise === 'boss')!;

function fight({ known = [] as string[], calm = false } = {}) {
  const events: GameEvent[] = [];
  const run = emptyRun();
  const world = new World({ stops: [stop], run, known, calm, emit: (event) => events.push(event) });
  const input = new Input();
  const step = (actions: readonly Action[] = []) => {
    input.hold(actions);
    world.step(STEP, input);
    input.endStep();
  };
  const decide = runner();
  /** Plays well until something happens. */
  const until = (over: () => boolean) => {
    for (let time = 0; !over() && time < 60; time += STEP) step(decide(world, STEP));
  };
  const count = (type: GameEvent['type']) => events.filter((event) => event.type === type).length;
  return { world, run, events, step, until, count };
}

describe('the last Monolith (0007, CA-9)', () => {
  it('is the last stop of the journey, with four rounds of four different controls', () => {
    expect(buildCircuit(levels).at(-1)?.key).toBe(stop.key);
    const rounds = roundsOf('boss');
    expect(rounds).toHaveLength(4);
    expect(new Set(rounds.map(({ id }) => exerciseOf(id).control)).size).toBe(4);
    expect(roundsOf('squat')).toHaveLength(1);
    expect(roundAt('squat', 0).name).toBe(exerciseOf('squat').name);
  });

  it('loses a light and gives ground with each repetition, and falls with the last one', () => {
    const { world, run, until, count } = fight();
    until(() => world.phase === 'train');
    const boss = world.boss!;
    expect(boss.left).toBe(repsOf('boss'));
    until(() => world.training.done === 1);
    expect(boss.left).toBe(boss.total - 1);
    expect(boss.place).toBeGreaterThan(boss.x);
    until(() => run.result !== null);
    expect(run).toMatchObject({ result: 'done', noReps: 0 });
    expect(boss.left).toBe(0);
    expect(run.time).toBeLessThanOrEqual(9);
    expect([count('round'), count('collapse')]).toEqual([3, 1]);
  });

  it('stops the clock before each round until somebody begins', () => {
    const { world, run, step, until } = fight();
    for (let round = 0; round < 4; round += 1) {
      until(() => world.training.at === round && world.waiting);
      const { time } = run;
      for (let wait = 0; wait < 2; wait += STEP) step();
      expect(run.time).toBeCloseTo(time, 1);
    }
  });

  it('does not begin a round with the hammering of the one before', () => {
    const { world, run, step, until } = fight({ known: roundsOf('boss').map(({ id }) => id) });
    until(() => world.training.at === 2 && world.training.done === world.training.total - repsOfRound(3));
    // As fast as the third round asks for, from its last repetition on.
    for (let now = 0; now < 2; now += STEP) step(now % 0.14 < 0.07 ? ['act'] : []);
    expect(world.training.at).toBe(3);
    expect(world.waiting).toBe(true);
    expect(run.noReps).toBe(0);
    for (let now = 0; now < 0.6; now += STEP) step();
    step(['act']);
    step();
    expect(world.waiting).toBe(false);
  });

  it('gives no light back for a mistake', () => {
    const { world, step, until } = fight();
    until(() => world.training.at === 1 && !world.waiting);
    const { left } = world.boss!;
    for (let time = 0; time < 1.5; time += STEP) step(time % 0.2 < 0.1 ? ['jump', 'left', 'down'] : []);
    expect(world.boss!.left).toBeLessThanOrEqual(left);
  });

  it('can be skipped whole, and what was behind it is seen', () => {
    const { world, run, step, until } = fight();
    until(() => world.phase === 'train');
    expect(world.canSkip).toBe(false);
    for (let time = 0; time < 9; time += STEP) step();
    expect(world.canSkip).toBe(true);
    world.skip();
    expect(run.result).toBe('scaled');
    expect(world.boss!.left).toBe(0);
  });

  it('changes places at once with reduced motion', () => {
    const { world, until, step } = fight({ calm: true });
    until(() => world.training.at === 1);
    step();
    expect(world.boss!.x).toBe(world.player.x - world.spot.x + roundsOf('boss')[1].reach!);
    expect(world.boss!.place).toBe(world.boss!.x);
  });
});

/** Repetitions of a round. */
const repsOfRound = (at: number): number => roundsOf('boss')[at].create(Math.random).total;
