import { describe, expect, it } from 'vitest';
import { levels } from '../content';
import { Input } from '../engine/input';
import { STEP } from '../engine/loop';
import { buildCircuit } from './circuit';
import type { GameEvent } from './events';
import { Athlete } from './exercises/athlete';
import { EXERCISE_IDS, exerciseOf, type ExerciseId } from './exercises/registry';
import { emptyRun } from './save';
import { AGAIN } from './training';
import { SKIP_AFTER, World } from './world';

const stops = buildCircuit(levels).filter(({ level }) => level === 0);

function enter(exercise: ExerciseId = 'double-unders', known: readonly string[] = []) {
  const events: GameEvent[] = [];
  const run = emptyRun();
  const world = new World({ stops: [{ ...stops[0], exercise }, ...stops.slice(1)], run, emit: (event) => events.push(event), known });
  const input = new Input();
  const step = (seconds: number) => {
    for (let time = 0; time < seconds - STEP / 2; time += STEP) {
      world.step(STEP, input);
      input.endStep();
    }
  };
  /** Runs until the workout starts by itself. */
  const arrive = () => {
    input.hold(['right']);
    while (!world.exercise && world.time < 3) step(STEP);
  };
  /** Any key ends the demonstration. */
  const begin = () => {
    input.hold([]);
    step(0.32);
    input.hold(['down']);
    step(STEP);
    input.hold([]);
    step(STEP);
  };
  const train = () => {
    if (world.waiting) begin();
    const athlete = new Athlete();
    while (world.training.id && world.exercise && world.time < 20) {
      input.hold(athlete.actions(world.training.id, world.exercise, STEP));
      step(STEP);
    }
  };
  return { world, input, run, step, arrive, begin, train, happened: (type: GameEvent['type']) => events.filter((event) => event.type === type).length };
}

describe('a stop (CA-2)', () => {
  it('starts its workout on arrival, in less than a second', () => {
    const { world, arrive, happened } = enter();
    arrive();
    expect(world.time).toBeLessThan(1);
    expect(happened('exercise-start')).toBe(1);
  });

  it('lets nobody through until it is done, whatever is pressed', () => {
    const { world, input, run, arrive, step, happened } = enter('sled');
    arrive();
    for (const keys of [['right'], ['right', 'jump'], ['left'], ['act']] as const) {
      input.hold([...keys]);
      step(1.5);
    }
    expect(world.exercise).not.toBeNull();
    expect(world.player.x).toBeLessThan(world.spot.barrier);
    expect(run.result).toBeNull();
    expect(happened('stop')).toBe(0);
  });

  it('opens the way when it is done', () => {
    const { run, arrive, train, happened } = enter();
    arrive();
    train();
    expect(run).toMatchObject({ result: 'done', noReps: 0 });
    expect(run.reps).toBeGreaterThan(0);
    expect(happened('stop')).toBe(1);
  });

  it('neither goes on by itself nor stops the clock once it has started', () => {
    const { run, arrive, begin, step } = enter();
    arrive();
    begin();
    const { time } = run;
    step(5);
    expect(run.result).toBeNull();
    expect(run.time - time).toBeCloseTo(5, 1);
  });
});

describe('showing how it is done (CA-19)', () => {
  it.each(EXERCISE_IDS)('%s: does it once, with its keys, and then waits for the player, and counts nothing', (id) => {
    const { world, run, input, arrive, step, happened } = enter(id);
    arrive();
    input.hold([]);
    const { time } = run;
    const swarm = world.swarm!.foes.map(({ x }) => x);
    const { training } = world;
    const pressed = new Set<string>();
    let seconds = 0;
    let done = 0;
    for (; training.demo && seconds < 10; seconds += STEP) {
      for (const key of training.demo.pressed) pressed.add(key);
      done = training.demo.exercise.done;
      step(STEP);
    }
    expect(done).toBe(1);
    expect(seconds).toBeGreaterThan(0.5);
    expect(seconds).toBeLessThan(4);
    expect(exerciseOf(id).keys).toEqual(expect.arrayContaining([...pressed]));
    // Then it is for the player: nothing moves until they begin or, after a while, it is shown again.
    step(AGAIN - 0.1);
    expect(world.waiting).toBe(true);
    expect(training.demo).toBeNull();
    expect(training.shown).toBe(world.exercise);
    step(0.2);
    expect(training.demo).not.toBeNull();
    expect(run).toMatchObject({ reps: 0, noReps: 0, result: null, time });
    expect(world.exercise!.done).toBe(0);
    expect(world.swarm!.foes.map(({ x }) => x)).toEqual(swarm);
    expect(happened('rep') + happened('no-rep') + happened('hurt')).toBe(0);
  });

  it('is not needed by whoever has already done that movement: it only waits (CA-19)', () => {
    const { world, arrive } = enter('sled', ['sled']);
    arrive();
    expect(world.waiting).toBe(true);
    expect(world.training.demo).toBeNull();
  });

  it.each(['class', 'box-jumps'] as const)('%s: shows the same arrows that it asks for, whole and one at a time (CA-22)', (id) => {
    const { world, input, arrive, step } = enter(id);
    arrive();
    input.hold([]);
    const { training } = world;
    const asked = world.exercise!.cue;
    if (asked.kind !== 'moves') throw new Error('no arrows');
    const keys: string[] = [];
    let down = false;
    while (training.demo) {
      const { exercise, pressed } = training.demo;
      if (pressed.length && !down) keys.push(...pressed);
      down = pressed.length > 0;
      expect(exercise.cue).toMatchObject({ kind: 'moves', moves: asked.moves });
      step(STEP);
    }
    expect(keys).toEqual(asked.moves);
    expect(world.exercise!.cue).toEqual({ ...asked, entered: 0, hidden: false });
  });

  it('asks for what it has shown', () => {
    const { world, arrive, begin } = enter('box-jumps');
    arrive();
    const { cue } = world.training.demo!.exercise;
    begin();
    expect(world.waiting).toBe(false);
    expect(world.exercise!.cue).toEqual(cue);
  });

  it('starts with a new press, not with the one that brought the player there', () => {
    const { world, input, arrive, step } = enter();
    arrive();
    step(1);
    expect(world.waiting).toBe(true);
    input.hold([]);
    step(0.1);
    input.hold(['right']);
    step(0.05);
    expect(world.waiting).toBe(false);
  });

  it('starts with a key that came a bit early and is still down', () => {
    const { world, input, arrive, step } = enter('snatch');
    arrive();
    input.hold([]);
    step(0.1);
    input.hold(['act']);
    step(0.1);
    expect(world.waiting).toBe(true);
    step(0.4);
    expect(world.waiting).toBe(false);
    expect(world.exercise!.motion).toBeGreaterThan(0);
  });

  it('is not there for whoever trains at home', () => {
    const { world } = enter();
    const home = new World({ stops: [stops[0]], run: emptyRun(), emit: () => undefined, peaceful: true });
    home.player.x = home.spot.x;
    home.step(STEP, new Input());
    expect(home.exercise).not.toBeNull();
    expect(home.waiting).toBe(false);
    expect(world.waiting).toBe(false);
  });
});

describe('the bugs that come while training (CA-17)', () => {
  it('brings one for each repetition, and each repetition gets rid of one', () => {
    const { world, arrive, train, happened } = enter();
    arrive();
    const { total } = world.exercise!;
    expect(world.swarm?.left).toBe(total);
    train();
    expect(happened('swat')).toBe(total);
    expect(world.swarm?.left).toBe(0);
  });

  it('bites whoever does nothing: the streak is lost, and no repetition', () => {
    const { world, input, arrive, begin, step, happened } = enter('sled');
    arrive();
    begin();
    step(0.4);
    for (const key of ['right', 'act', 'right', 'act'] as const) {
      input.hold([key]);
      step(0.05);
    }
    input.hold([]);
    expect(world.exercise?.done).toBe(1);
    expect(world.score.streak).toBe(1);
    while (!happened('hurt') && world.time < 12) step(STEP);
    expect(happened('hurt')).toBe(1);
    expect(world.score.streak).toBe(0);
    expect(world.exercise?.done).toBe(1);
    expect(world.player.stunned).toBeGreaterThan(0);
    // They go back before trying again.
    step(2);
    expect(happened('hurt')).toBe(1);
  });
});

describe('reading (CA-18)', () => {
  const finish = () => {
    const stop = enter();
    stop.arrive();
    stop.train();
    stop.world.exit = { x: stop.world.spot.barrier + 12, time: 0.45 };
    stop.input.hold([]);
    return stop;
  };

  it('waits for as long as it takes, with the clock stopped, and then runs on', () => {
    const { world, input, run, step, happened } = finish();
    const { time } = run;
    step(30);
    expect(world.phase).toBe('read');
    input.hold(['right']);
    step(0.1);
    expect(world.phase).toBe('leave');
    step(0.5);
    expect(happened('left')).toBe(1);
    expect(world.player.x).toBe(world.spot.barrier + 12);
    expect(run.time).toBe(time);
  });

  it('goes on neither with the keys of the workout nor with one that was already down', () => {
    const { world, input, step } = finish();
    for (const key of ['act', 'jump', 'down', 'left'] as const) {
      input.hold([key]);
      step(0.2);
      input.hold([]);
      step(0.2);
    }
    expect(world.phase).toBe('read');
    const other = finish();
    other.input.hold(['right']);
    other.step(2);
    expect(other.world.phase).toBe('read');
  });

  it('goes on with the button of the card too', () => {
    const { world, step } = finish();
    world.goOn();
    step(0.3);
    expect(world.phase).toBe('read');
    step(0.3);
    expect(world.phase).toBe('leave');
  });

  it('after the last one, it takes to the result instead', () => {
    const { world, input, step, happened } = finish();
    world.exit = null;
    step(1);
    expect(happened('result')).toBe(0);
    input.hold(['right']);
    step(0.1);
    expect(happened('result')).toBe(1);
    expect(world.phase).toBe('read');
  });
});

describe('skipping (CA-6)', () => {
  it('is not there before 8 s, and then it opens the way without a repetition', () => {
    const { world, input, run, arrive, step } = enter();
    arrive();
    input.hold([]);
    step(SKIP_AFTER - 0.2);
    expect(world.canSkip).toBe(false);
    world.skip();
    expect(run.result).toBeNull();
    step(0.4);
    expect(world.canSkip).toBe(true);
    world.skip();
    expect(run).toMatchObject({ result: 'scaled', reps: 0 });
    expect(world.canSkip).toBe(false);
  });
});

describe('arriving (R-4)', () => {
  it('counts nothing as a mistake for 0.3 s, nor a key that was already down', () => {
    const { world, input, step, happened } = enter('snatch');
    input.hold(['right', 'act']);
    while (!world.exercise) step(STEP);
    step(1.4);
    expect(happened('no-rep')).toBe(0);
    expect(world.waiting).toBe(true);

    const rope = enter();
    rope.arrive();
    rope.begin();
    rope.input.hold(['act']);
    rope.step(0.1);
    rope.input.hold([]);
    rope.step(0.25);
    expect(rope.happened('no-rep')).toBe(0);
    rope.input.hold(['act']);
    rope.step(0.05);
    expect(rope.happened('no-rep')).toBe(1);
  });

  it('does not count the key that starts it as a mistake, but does its work if it is the right one', () => {
    for (const right of [true, false]) {
      const { world, input, arrive, step, happened } = enter('box-jumps');
      arrive();
      input.hold([]);
      step(0.35);
      const { cue } = world.exercise!;
      const move = cue.kind === 'moves' ? cue.moves[0] : 'jump';
      input.hold([right ? move : move === 'left' ? 'right' : 'left']);
      step(STEP);
      expect(world.waiting).toBe(false);
      expect(happened('no-rep')).toBe(0);
      expect(world.exercise!.cue).toMatchObject({ entered: right ? 1 : 0 });
    }
  });

  it('takes the jump key for the action one, unless jumping is part of it', () => {
    const { input, arrive, begin, step, happened } = enter();
    arrive();
    begin();
    step(0.35);
    input.hold(['jump']);
    step(0.05);
    // Too soon, so it does not count: but it was heard.
    expect(happened('no-rep')).toBe(1);
  });

  it('starts the clock with the first move', () => {
    const { run, input, step } = enter();
    step(2);
    expect(run.time).toBe(0);
    input.hold(['right']);
    step(0.2);
    expect(run.time).toBeCloseTo(0.2, 1);
  });
});
