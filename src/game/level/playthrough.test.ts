import { describe, expect, it } from 'vitest';
import { levels } from '../../content';
import { Input } from '../../engine/input';
import { STEP } from '../../engine/loop';
import { runner } from '../../testing/bot';
import { play } from '../../testing/play';
import { Course, DASH_TIME, TRIP_TIME } from '../course';
import type { GameEvent } from '../events';
import { SaveFile } from '../save';
import { ACHIEVEMENT_IDS, finalLevel, tally } from '../score';

const perfect = play();
const clumsy = play({ clumsy: true });
const count = perfect.course.stops.length;
const clockOf = ({ save, course }: ReturnType<typeof play>) => tally(save.view, course.stops).time;

describe('the whole circuit (0007, CA-10)', () => {
  it('takes 5.4 s of clock for each stop to somebody who never fails', () => {
    expect(perfect.course.results).toEqual(Array(count).fill('done'));
    expect(clockOf(perfect) / count).toBeLessThanOrEqual(5.4);
    expect(tally(perfect.save.data, perfect.course.stops)).toMatchObject({ noReps: 0 });
    expect(finalLevel(perfect.save.data, perfect.course.stops)).toBe('games');
  });

  it('takes less than 6 s of clock to somebody who reads what to do, reacts late and gets each workout wrong once', () => {
    expect(clumsy.course.results).toEqual(Array(count).fill('done'));
    expect(tally(clumsy.save.data, clumsy.course.stops).noReps).toBeGreaterThanOrEqual(count * 0.6);
    expect(clockOf(clumsy) / count).toBeLessThan(6);
  });
});

describe('the quick course (0007, CA-3)', () => {
  it('takes less than 26 s of clock without a mistake, and less than 30 s with one in each workout', () => {
    const { save, course } = play({ quick: true });
    expect(course.results).toEqual(Array(course.stops.length).fill('done'));
    expect(finalLevel(save.view, course.stops, true)).toBe('games');
    expect(clockOf({ save, course } as ReturnType<typeof play>)).toBeLessThan(26);
    expect(clockOf(play({ quick: true, clumsy: true }))).toBeLessThan(30);
  });
});

describe('on the way', () => {
  it('goes through every stop once, and only a change of chapter brings another scenery', () => {
    const moves = perfect.events.flatMap((event) => (event.type === 'move' ? [event] : []));
    expect(moves).toHaveLength(count - 1);
    expect(moves.filter(({ chapter }) => chapter)).toHaveLength(levels.length - 1);
    expect(moves.some(({ jump }) => jump)).toBe(false);
    expect(perfect.events.filter(({ type }) => type === 'finish')).toHaveLength(1);
  });

  it('never cuts: the character runs from one stop to the next, chapters included (CA-7)', () => {
    expect(perfect.leap).toBeLessThan(5);
    expect(DASH_TIME).toBeLessThanOrEqual(0.6);
    expect(TRIP_TIME).toBeLessThanOrEqual(1.8);
  });

  it('is where it has to be at once with reduced motion (CA-7)', () => {
    const calm = play({ calm: true });
    expect(calm.course.results).toEqual(Array(count).fill('done'));
    expect(calm.events.every((event) => event.type !== 'move' || event.jump)).toBe(true);
  });

  it('sends a bug flying with every repetition, and none is left (CA-17)', () => {
    const number = (type: GameEvent['type']) => perfect.events.filter((event) => event.type === type).length;
    expect(number('swat')).toBe(number('rep'));
  });

  it('gets everywhere just by running, whatever comes (CA-20)', () => {
    const course = new Course({ levels, save: new SaveFile(null, ACHIEVEMENT_IDS), level: 0, emit: () => undefined });
    const input = new Input();
    const athlete = runner();
    let running = 0;
    while (!course.over) {
      const { world } = course;
      running = world.phase === 'run' ? running + STEP : 0;
      expect(running, world.spot.stop.key).toBeLessThan(4);
      input.hold(world.phase === 'run' ? ['right'] : athlete(world, STEP));
      course.step(STEP, input);
      input.endStep();
    }
  });

  it('begins every run with the player: nobody has moved before', () => {
    const save = new SaveFile(null, ACHIEVEMENT_IDS);
    const course = new Course({ levels, save, level: 1, emit: () => undefined });
    const { world } = course;
    const places = () => world.level.enemies.map(({ x, y }) => [x, y]);
    const before = places();
    const input = new Input();
    for (let time = 0; time < 3; time += STEP) course.step(STEP, input);
    expect(places()).toEqual(before);
    input.hold(['right']);
    for (let time = 0; time < 0.5; time += STEP) course.step(STEP, input);
    const own = (index: number) => world.level.enemies[index].at === 0;
    places().forEach((place, index) => (own(index) ? expect(place).not.toEqual(before[index]) : expect(place).toEqual(before[index])));
  });

  it('hides a crate in the last chapter that an ordinary jump can hit (CA-14)', () => {
    const save = new SaveFile(null, ACHIEVEMENT_IDS);
    const events: string[] = [];
    const course = new Course({ levels, save, level: levels.length - 1, emit: ({ type }) => events.push(type) });
    const last = course.stops.length - 1;
    for (let at = 0; at < last; at += 1) save.stop(course.stops[at].key).result = 'done';
    course.visit(levels.length - 1);
    const { world } = course;
    expect(course.at).toBe(last);
    const { crate } = world.level;
    const input = new Input();
    for (let time = 0; time < 1.2 && world.phase === 'run'; time += STEP) {
      input.hold(world.player.x > crate!.x - 18 ? ['right', 'jump'] : ['right']);
      course.step(STEP, input);
      input.endStep();
    }
    expect(events).toContain('secret');
  });
});
