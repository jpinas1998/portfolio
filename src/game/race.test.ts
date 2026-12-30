import { describe, expect, it } from 'vitest';
import { levels, quickLevels } from '../content';
import { play } from '../testing/play';
import { buildCircuit } from './circuit';
import { Course } from './course';
import type { GhostPose } from './ghost';
import { parseSave, SaveFile, type Race } from './save';
import { ACHIEVEMENT_IDS, newAchievements, tally } from './score';

const first = play({ quick: true, clumsy: true });
const kept = structuredClone(first.save.data);
const course0 = first.course.stops[0].key;
const again = (change: (race: Race) => void = () => undefined, options = {}) => {
  const save = new SaveFile(null, ACHIEVEMENT_IDS, true);
  save.data = structuredClone(kept);
  change(save.data.quick);
  return play({ quick: true, save, ...options });
};

describe('the best time (0007, CA-15)', () => {
  it('is the first one, and it is kept with everything it takes to see it again', () => {
    const { best, stops } = kept.quick;
    expect(first.course.outcome).toEqual({ gap: null, best: true });
    expect(best).toEqual({ time: tally(first.save.view, first.course.stops).time, course: first.course.id, stops });
    expect(JSON.stringify(best).length).toBeLessThan(8000);
  });

  it('tells after each stop how far it is, and at the end if there is a new one', () => {
    const gaps: (number | null)[] = [];
    const second = again(undefined, { watch: (_: unknown, { gap }: Course) => gap !== gaps.at(-1) && gaps.push(gap) });
    const { outcome, gap } = second.course;
    const time = tally(second.save.view, second.course.stops).time;
    expect(gaps.length).toBeGreaterThanOrEqual(second.course.stops.length);
    expect(outcome!.gap).toBeCloseTo(time - kept.quick.best!.time, 3);
    expect(gap).toBe(outcome!.gap);
    expect(outcome!.best).toBe(time < kept.quick.best!.time);
    expect(second.save.race.best!.time).toBe(Math.min(time, kept.quick.best!.time));
  });

  it('is only beaten by a faster one', () => {
    const { course, save } = again(({ best }) => (best!.time = 1));
    expect(course.outcome!.best).toBe(false);
    expect(save.race.best!.time).toBe(1);
  });

  it('stops being compared as soon as something is skipped', () => {
    const save = new SaveFile(null, ACHIEVEMENT_IDS, true);
    save.data = structuredClone(kept);
    save.restart();
    save.stop(course0).result = 'scaled';
    const gaps = new Set<number | null>();
    const { course } = play({ quick: true, save, watch: (_, { gap }) => gaps.add(gap) });
    expect(course.over).toBe(true);
    expect([...gaps]).toEqual([null]);
  });

  it('counts the stops that were saved before there were paths, as the total does', () => {
    const { course, save } = again(({ best }) => Object.assign(best!.stops[course0], { path: [], marks: [] }));
    expect(course.outcome!.gap).toBeCloseTo(tally(save.view, course.stops).time - kept.quick.best!.time, 3);
  });

  it('cannot be compared with another course, nor with the same stops and other movements', () => {
    const { course, save } = again(({ best }) => (best!.course = best!.course.replace('boss', 'worm')));
    expect(course.outcome).toEqual({ gap: null, best: true });
    expect(save.race.best!.course).toBe(course.id);
  });

  it('is not given for a course with something skipped, nor for a chapter played apart', () => {
    const { save, course } = again((race) => {
      race.stops[course0].result = 'scaled';
      for (const key of Object.keys(race.stops)) if (key !== course0) delete race.stops[key];
      race.best = null;
    });
    expect(course.outcome).toBeNull();
    expect(save.race.best).toBeNull();
    const apart = new SaveFile(null, ACHIEVEMENT_IDS, true);
    apart.data = structuredClone(kept);
    new Course({ levels: quickLevels, save: apart, level: 0, emit: () => undefined }).choose(1);
    const played = play({ quick: true, save: apart });
    expect(played.course.outcome).toBeNull();
    expect(played.course.gap).toBeNull();
    expect(apart.race.best).toEqual(kept.quick.best);
  });
});

describe('running against oneself (0007, CA-7 and CA-8)', () => {
  it('gets to each stop and does each repetition when it did that time, and changes nothing for the player', () => {
    const seen = new Map<string, { time: number; pose: GhostPose }[]>();
    const second = again(undefined, {
      watch: ({ ghost, run, spot }: Course['world']) => {
        if (!ghost) return;
        const list = seen.get(spot.stop.key) ?? [];
        seen.set(spot.stop.key, [...list, { time: run.time, pose: ghost.at(run.time) }]);
      },
    });
    for (const { key } of second.course.stops) {
      const { marks, path } = kept.quick.best!.stops[key];
      const list = seen.get(key)!;
      marks.forEach((mark, index) => {
        const when = list.find(({ pose }) => pose.reps > index)?.time;
        if (when !== undefined) expect(Math.abs(when - mark), `${key} ${index}`).toBeLessThan(0.1);
      });
      expect(Math.abs(list[0].pose.x - path[0]), key).toBeLessThan(3);
    }
    const alone = again((race) => (race.best = null));
    expect(tally(second.save.view, second.course.stops)).toMatchObject({ time: tally(alone.save.view, alone.course.stops).time, reps: tally(alone.save.view, alone.course.stops).reps });
  });

  it('does not stay behind once everything is finished', () => {
    const save = new SaveFile(null, ACHIEVEMENT_IDS, true);
    save.data = structuredClone(kept);
    const course = new Course({ levels: quickLevels, save, level: 0, emit: () => undefined });
    expect([course.over, course.world.ghost]).toEqual([true, null]);
  });

  it('is not there without a path, with a damaged one or with reduced motion', () => {
    const ghosts = (change: (race: Race) => void, calm = false) => {
      let count = 0;
      again(change, { calm, watch: ({ ghost }: Course['world']) => (count += Number(ghost !== null)) });
      return count;
    };
    const noPath = (race: Race) => Object.values(race.best!.stops).forEach((run) => (run.path = []));
    expect(ghosts(() => undefined)).toBeGreaterThan(0);
    expect(ghosts(noPath)).toBe(0);
    expect(ghosts(() => undefined, true)).toBe(0);
    const text = JSON.stringify(kept).replaceAll(/"path":\[[^\]]*\]/g, '"path":[1,"x"]').replaceAll(/"marks":\[[^\]]*\]/g, '"marks":{"a":1}');
    const damaged = parseSave(text, ACHIEVEMENT_IDS);
    expect(Object.values(damaged.quick.best!.stops).every(({ path, marks }) => !path.length && !marks.length)).toBe(true);
  });
});

describe('two courses (0007, CA-4 and CA-16)', () => {
  it('leave each other as they were, and share what was read, learnt and earned', () => {
    const save = new SaveFile(null, ACHIEVEMENT_IDS);
    save.stop('kods/reports').result = 'done';
    Object.assign(save.data, { chapter: 'kods', best: { time: 90, course: 'x', stops: {} } });
    const before = structuredClone({ ...save.data, quick: null });
    const quick = new SaveFile(null, ACHIEVEMENT_IDS, true);
    quick.data = save.data;
    play({ quick: true, save: quick });
    const { stops, best, whole, chapter } = save.data;
    expect({ stops, best, whole, chapter }).toEqual({ stops: before.stops, best: before.best, whole: before.whole, chapter: before.chapter });
    expect(Object.keys(save.data.quick.stops)).toHaveLength(4);
    expect(Object.values(save.data.read).flat()).toHaveLength(4);
    const race = structuredClone(save.data.quick);
    save.restart();
    save.forget(['kods/reports']);
    expect(save.data.quick).toEqual(race);
  });

  it('both give the boss, and neither gives the personal record for it', () => {
    const earned = newAchievements(kept, buildCircuit(levels));
    expect(earned).toEqual(expect.arrayContaining(['first-rep', 'boss']));
    for (const id of ['pr', 'time-cap', 'loaded-bar', 'flawless'] as const) expect(earned).not.toContain(id);
  });
});
