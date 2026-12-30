import { describe, expect, it } from 'vitest';
import { levels } from '../content';
import { SKINS } from '../art/skins';
import { buildCircuit } from './circuit';
import { Course } from './course';
import { emptyRun, emptySave, parseSave, SaveFile, V1_SECRET_KEY, type Save } from './save';
import { SAVE_KEY } from './save-key';
import {
  ACHIEVEMENT_IDS,
  ACHIEVEMENTS,
  achievementsFor,
  finalLevel,
  multiplierFor,
  newAchievements,
  tally,
  timeCap,
  unlockedSkins,
  type AchievementId,
} from './score';

const circuit = buildCircuit(levels);
const [first] = circuit;

/** Every stop done, at so many seconds each. */
function perfect(pace = 4): Save {
  const save = emptySave();
  for (const { key, chapter, station } of circuit) {
    save.stops[key] = { ...emptyRun(), result: 'done', time: pace, reps: 20 };
    (save.read[chapter.id] ??= []).push(station.id);
  }
  return save;
}

const memory = (items: Record<string, string> = {}) => ({
  items,
  getItem: (key: string) => items[key] ?? null,
  setItem: (key: string, value: string) => void (items[key] = value),
});

describe('final level (CA-13)', () => {
  it('waits until every stop is finished', () => {
    const save = perfect();
    save.stops[first.key].result = null;
    expect(finalLevel(save, circuit)).toBeNull();
  });

  it('goes by the pace, and is Scaled if anything was skipped', () => {
    expect(timeCap(20)).toBe(120);
    expect(finalLevel(perfect(5.9), circuit)).toBe('games');
    expect(finalLevel(perfect(6), circuit)).toBe('rx-plus');
    expect(finalLevel(perfect(7.4), circuit)).toBe('rx-plus');
    expect(finalLevel(perfect(7.5), circuit)).toBe('rx');
    const save = perfect();
    save.stops[first.key].result = 'scaled';
    expect(finalLevel(save, circuit)).toBe('scaled');
    const four = circuit.slice(0, 4);
    expect(timeCap(4, true)).toBe(30);
    expect([7.4, 7.5, 9.3, 9.4].map((pace) => finalLevel(perfect(pace), four, true))).toEqual(['games', 'rx-plus', 'rx-plus', 'rx']);
  });

  it('loads the bar with what was done, not with what was skipped, and ignores stops that are gone', () => {
    const save = perfect();
    save.stops['gone/for-good'] = { ...emptyRun(), result: 'done', time: 999 };
    const whole = tally(save, circuit);
    expect(whole.skills).toHaveLength(whole.skillTotal);
    expect(whole.time).toBe(4 * circuit.length);
    expect(whole.medals).toBe(whole.medalTotal);
    for (const { key } of circuit) save.stops[key].result = 'scaled';
    expect(tally(save, circuit)).toMatchObject({ skills: [], medals: 0, read: circuit.length });
  });
});

describe('achievements (CA-13)', () => {
  const finish = (save: Save, exercise: string) => {
    const stop = circuit.find((candidate) => candidate.exercise === exercise);
    if (stop) save.stops[stop.key] = { ...emptyRun(), result: 'done' };
  };
  const cases: [AchievementId, (save: Save) => void][] = [
    ['first-rep', (save) => (save.stops[first.key] = { ...emptyRun(), result: 'done' })],
    ['reader', (save) => (save.read = perfect().read)],
    ['loaded-bar', (save) => (save.stops = perfect().stops)],
    ['monolith', (save) => finish(save, 'wall-ball')],
    ['exterminator', (save) => (save.bugs = 20)],
    ['unbroken', (save) => (save.bestStreak = 5)],
    ['flawless', (save) => circuit.filter(({ level }) => level === 0).forEach(({ key }) => (save.stops[key] = { ...emptyRun(), result: 'done' }))],
    ['time-cap', (save) => (save.stops = perfect(5).stops)],
    ['pr', (save) => (save.pr = true)],
    ['boss', (save) => (save.quick.stops[circuit.at(-1)!.key] = { ...emptyRun(), result: 'done', marks: [3] })],
    ['secret', (save) => (save.secret = true)],
    ['sudo', (save) => (save.sudo = true)],
  ];

  it('covers all of them', () => {
    expect([...cases.map(([id]) => id), 'all'].sort()).toEqual([...ACHIEVEMENT_IDS].sort());
  });

  it.each(cases)('gives %s when its condition is met, and not before', (id, meet) => {
    const save = emptySave();
    expect(newAchievements(save, circuit)).toEqual([]);
    meet(save);
    expect(newAchievements(save, circuit)).toContain(id);
  });

  it('does not give anything for skipping, for a slow race or for 19 bugs', () => {
    const save = emptySave();
    for (const { key } of circuit) save.stops[key] = { ...emptyRun(), result: 'scaled', time: 9 };
    Object.assign(save, { bugs: 19, bestStreak: 4 });
    expect(newAchievements(save, circuit)).toEqual([]);
  });

  it('does not give the boss for a stop that was saved when it was another movement (0007, R-17)', () => {
    const save = emptySave();
    finish(save, 'boss');
    expect(newAchievements(save, circuit)).not.toContain('boss');
  });

  it('neither shows nor asks for the ones whose movement is not in the game', () => {
    const without = circuit.filter(({ exercise }) => exercise !== 'wall-ball');
    const save = emptySave();
    expect(achievementsFor(save, without)).not.toContain('monolith');
    save.achievements = achievementsFor(save, without).filter((id) => id !== 'all' && id !== 'sudo');
    expect(newAchievements(save, without)).toEqual([]);
    save.sudo = true;
    expect(newAchievements(save, without)).toEqual(['sudo', 'all']);
    save.achievements = [...ACHIEVEMENT_IDS];
    expect(achievementsFor(save, without)).toEqual(ACHIEVEMENT_IDS);
    expect(newAchievements(save, without)).toEqual([]);
    expect(unlockedSkins(save).sort()).toEqual(['gold', 'hard-hat', 'joaquin', 'lab-coat', 'professor']);
  });

  it('unlocks looks that the player can wear', () => {
    for (const { skin } of Object.values(ACHIEVEMENTS)) if (skin) expect(SKINS[skin].playable).toBe(true);
  });

  it('multiplies from five in a row, up to four times', () => {
    expect([0, 4, 5, 10, 15, 90].map(multiplierFor)).toEqual([1, 1, 2, 3, 4, 4]);
  });
});

describe('saved progress', () => {
  it.each([
    ['nothing', null],
    ['broken text', '{"version":3,'],
    ['another version', '{"version":7,"bugs":3}'],
    ['something else', '[1,2]'],
  ])('starts afresh with %s', (_, text) => {
    expect(parseSave(text, ACHIEVEMENT_IDS)).toEqual(emptySave());
  });

  it('keeps what is good and drops what is damaged', () => {
    const save = parseSave(
      JSON.stringify({
        version: 3,
        chapter: 'kods',
        bugs: 'many',
        skin: 'coach',
        best: { time: 'fast', course: 'a' },
        achievements: ['reader', 'cheater'],
        sound: { muted: true, music: 9 },
        stops: { 'kods/reports': { time: 12.5, reps: -4, result: 'open' }, 'etreew/voltia': 'x' },
      }),
      ACHIEVEMENT_IDS,
    );
    expect(save).toMatchObject({ chapter: 'kods', bugs: 0, skin: 'joaquin', best: null, achievements: ['reader'] });
    expect(save.sound).toEqual({ muted: true, music: 0.7, effects: 0.8 });
    expect(save.stops).toEqual({ 'kods/reports': { ...emptyRun(), time: 12.5 }, 'etreew/voltia': emptyRun() });
  });

  it('keeps from the long levels what the player earned, and not their times or plates (CA-9)', () => {
    const old = {
      version: 2,
      chapter: 'etreew',
      runs: { etreew: { time: 60, gate: 'done', cleared: true, taken: ['plate-python'] } },
      read: { etreew: ['voltia'] },
      bestTime: 240,
      bestStreak: 7,
      bugs: 12,
      secret: true,
      achievements: ['reader', 'monolith'],
      skin: 'professor',
      sound: { muted: true, music: 0.2, effects: 0.3 },
    };
    const save = parseSave(JSON.stringify(old), ACHIEVEMENT_IDS);
    expect(save).toEqual({
      ...emptySave(),
      read: old.read,
      bestStreak: 7,
      bugs: 12,
      secret: true,
      achievements: ['reader', 'monolith'],
      skin: 'professor',
      sound: old.sound,
    });
    expect(tally(save, circuit)).toMatchObject({ time: 0, skills: [], stops: { finished: 0 } });
  });

  it('comes back as it was saved', () => {
    const storage = memory();
    const file = new SaveFile(storage, ACHIEVEMENT_IDS);
    file.stop('kods/reports').reps = 7;
    file.markRead('kods', 'reports');
    expect(file.markRead('kods', 'reports')).toBe(false);
    file.write();
    expect(new SaveFile(storage, ACHIEVEMENT_IDS).data).toEqual(file.data);
  });

  it('does not undo what another tab saved', () => {
    const storage = memory();
    const old = new SaveFile(storage, ACHIEVEMENT_IDS);
    old.stop('kods/reports');
    old.write();
    const recent = new SaveFile(storage, ACHIEVEMENT_IDS);
    recent.markRead('kods', 'reports');
    recent.write();
    old.write();
    expect(new SaveFile(storage, ACHIEVEMENT_IDS).data.read).toEqual({ kods: ['reports'] });
    old.reload();
    expect(old.data.read).toEqual({ kods: ['reports'] });
  });

  it('plays on without storage or with one that fails', () => {
    const broken = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {
        throw new Error('full');
      },
    };
    for (const storage of [null, broken]) {
      const file = new SaveFile(storage, ACHIEVEMENT_IDS);
      expect(() => file.write()).not.toThrow();
      expect(file.data).toEqual(emptySave());
    }
  });

  it('turns the secret of the first version into an achievement without deleting it', () => {
    const storage = memory({ [V1_SECRET_KEY]: 'true' });
    const file = new SaveFile(storage, ACHIEVEMENT_IDS);
    expect(newAchievements(file.data, circuit)).toContain('secret');
    file.write();
    expect(storage.items[V1_SECRET_KEY]).toBe('true');
    expect(storage.items[SAVE_KEY]).toBeDefined();
  });
});

describe('the way around the circuit', () => {
  const enter = (level: number, save = emptySave()) => {
    const file = new SaveFile(null, ACHIEVEMENT_IDS);
    file.data = save;
    const events: string[] = [];
    const course = new Course({ levels, save: file, level, emit: ({ type }) => events.push(type) });
    /** Finishes the stop where it is, without playing it. */
    const finish = () => {
      const { world } = course;
      world.player.x = world.spot.x;
      const idle = { isDown: () => false, wasPressed: () => false, wasReleased: () => false, direction: 0 as const };
      for (let time = 0; !world.canSkip && time < 12; time += 0.05) course.step(0.05, idle);
      world.skip();
      world.goOn();
      const { at } = course;
      for (let time = 0; course.at === at && !course.over && time < 6; time += 0.05) course.step(0.05, idle);
    };
    return { course, file, events, finish };
  };
  const last = levels.length - 1;
  const inChapter = (level: number) => circuit.flatMap((stop, at) => (stop.level === level ? [at] : []));

  it('goes from a chapter in the middle to the ones that were left behind, and repeats nothing (CA-10)', () => {
    const { course, events, finish } = enter(last);
    const visited: number[] = [];
    while (!course.over && visited.length < 50) {
      visited.push(course.at);
      finish();
    }
    const [start] = inChapter(last);
    expect(visited).toEqual([...circuit.keys()].map((step) => (start + step) % circuit.length));
    expect(events.filter((type) => type === 'finish')).toHaveLength(1);
    expect(course.at).toBe(visited.at(-1));
  });

  it('goes on in the first stop to do of the chapter that is asked for, or else in the next one (CA-9)', () => {
    const save = emptySave();
    const [one, two] = inChapter(0);
    save.stops[circuit[one].key] = { ...emptyRun(), result: 'done', time: 3 };
    expect(enter(0, save).course.at).toBe(two);
    for (const at of inChapter(0)) save.stops[circuit[at].key] = { ...emptyRun(), result: 'done', time: 3 };
    const { course } = enter(0, save);
    expect(course.at).toBe(inChapter(1)[0]);
    course.visit(0);
    expect(tally(save, circuit).stops.finished).toBe(inChapter(0).length);
    expect(enter(0, perfect()).course.over).toBe(true);
  });

  it('plays a finished chapter again only when somebody chooses it', () => {
    const save = perfect();
    save.achievements = ['reader'];
    const { course } = enter(0, save);
    course.choose(last);
    expect(course.over).toBe(false);
    expect(course.at).toBe(inChapter(last)[0]);
    expect(tally(save, circuit)).toMatchObject({ stops: { finished: circuit.length - inChapter(last).length }, read: circuit.length });
    expect(save).toMatchObject({ whole: false, achievements: ['reader'] });
  });

  it('starts over with an empty bar, and keeps what was read and achieved', () => {
    const save = perfect();
    save.achievements = ['reader'];
    save.best = { time: 80, course: 'a', stops: {} };
    const { course } = enter(last, save);
    course.restart();
    expect(course.at).toBe(0);
    expect(tally(save, circuit)).toMatchObject({ time: 0, reps: 0, skills: [], read: circuit.length });
    expect(save).toMatchObject({ whole: true, best: { time: 80, course: 'a' }, achievements: ['reader'] });
  });
});
