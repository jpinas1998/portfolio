import { describe, expect, it } from 'vitest';
import { Input, type Action } from '../../engine/input';
import { STEP } from '../../engine/loop';
import { seededRandom } from '../../engine/random';
import { say } from '../../i18n/text';
import { Athlete } from './athlete';
import { EXERCISE_IDS, exerciseOf, PROGRAM, type ExerciseId } from './registry';
import type { Exercise } from './types';

const create = (id: ExerciseId): Exercise => exerciseOf(id).create(seededRandom('test'));

function play(exercise: Exercise, seconds: number, act: (dt: number, time: number) => readonly Action[]) {
  const input = new Input();
  const outcomes: string[] = [];
  let time = 0;
  for (; time < seconds && exercise.done < exercise.total; time += STEP) {
    input.hold(act(STEP, time));
    const outcome = exercise.update(STEP, input);
    if (outcome) outcomes.push(outcome);
    input.endStep();
  }
  return { outcomes, time };
}

describe.each(EXERCISE_IDS)('%s (CA-5)', (id) => {
  it('takes 3.5 s at most, and no miss, by doing what its cue says', () => {
    const exercise = create(id);
    const athlete = new Athlete();
    const { outcomes, time } = play(exercise, 20, (dt) => athlete.actions(id, exercise, dt));
    expect(exercise.done).toBe(exercise.total);
    expect(outcomes).not.toContain('miss');
    expect(time).toBeLessThanOrEqual(3.5);
  });

  it('never takes away a repetition, whatever is pressed', () => {
    const exercise = create(id);
    const random = seededRandom(id);
    const input = new Input();
    let best = 0;
    for (let step = 0; step < 6000 && exercise.done < exercise.total; step += 1) {
      if (step % 9 === 0) input.hold(random() < 0.5 ? [] : [(['act', 'left', 'right', 'jump', 'down'] as const)[Math.floor(random() * 5)]]);
      exercise.update(STEP, input);
      input.endStep();
      expect(exercise.done).toBeGreaterThanOrEqual(best);
      best = exercise.done;
      expect(exercise.motion).toBeGreaterThanOrEqual(0);
      expect(exercise.motion).toBeLessThanOrEqual(1.3);
      expect(exercise.progress).toBeGreaterThanOrEqual(0);
      expect(exercise.progress).toBeLessThanOrEqual(exercise.total);
    }
  });

  it('says how to play it in seven words at most', () => {
    const { hint, keys } = exerciseOf(id);
    for (const lang of ['en', 'es'] as const) {
      expect(say(hint, lang).split(' ').length).toBeLessThanOrEqual(7);
      for (const [, key] of say(hint, lang).matchAll(/\{(\w+)\}/g)) expect(keys).toContain(key);
    }
  });

  it('comes back to the floor where it can go on from', () => {
    const { path, room = 0, create: make } = exerciseOf(id);
    if (!path) return;
    const { total } = make(seededRandom('test'));
    expect(path(0, 0)).toEqual([0, expect.closeTo(0)]);
    for (let progress = 0; progress <= total; progress += 0.1) {
      const [x, y] = path(progress, progress % 1);
      expect(x).toBeLessThanOrEqual(room + 24);
      expect(y).toBeLessThanOrEqual(0.01);
    }
  });
});

describe('mistakes', () => {
  it('misses a double-under pressed too early', () => {
    expect(play(create('double-unders'), 0.3, () => ['act']).outcomes).toEqual(['miss']);
  });

  it('drops a bar that is held for too long', () => {
    expect(play(create('snatch'), 1.5, () => ['act']).outcomes).toContain('miss');
  });

  it('adds nothing when the same hand pushes twice', () => {
    const exercise = create('sled');
    const { outcomes } = play(exercise, 3, (_, time) => (time % 0.2 < 0.1 ? ['right'] : []));
    expect(exercise.done).toBe(0);
    expect(outcomes).not.toContain('miss');
  });

  it('asks for two presses in each turn of the double-unders', () => {
    const exercise = create('double-unders');
    const one = play(exercise, 1.05, (_, time) => (time > 0.7 && time < 0.75 ? ['act'] : []));
    expect(one.outcomes).toEqual(['step', 'miss']);
    expect(exercise.done).toBe(0);
    const again = create('double-unders');
    expect(play(again, 1.05, (_, time) => ((time > 0.68 && time < 0.73) || (time > 0.83 && time < 0.88) ? ['act'] : [])).outcomes).toEqual(['step', 'rep']);
  });

  it('loses the balance of whoever leans always to the same side', () => {
    const { outcomes } = play(create('handstand'), 3, () => ['left']);
    expect(outcomes).toContain('miss');
  });

  it.each(['farmer-walk', 'handstand'] as const)('gives nothing in %s to whoever touches a key and lets it go', (id) => {
    for (const first of ['act', 'left', 'right'] as const) {
      const exercise = exerciseOf(id).create(seededRandom(`${id}/${first}`));
      play(exercise, 20, (_, time) => (time < 0.1 ? [first] : []));
      expect(exercise.done).toBeLessThan(2);
    }
  });

  it.each(['squat', 'snatch', 'deadlift', 'wall-ball'] as const)('neither gives nor blames in %s for a key that a pause took away', (id) => {
    const exercise = create(id);
    const [key] = exerciseOf(id).keys;
    for (const seconds of [0.3, 0.45, 0.55, 0.65]) {
      play(exercise, seconds, () => [key]);
      const input = new Input();
      const outcomes = Array.from({ length: 60 }, () => exercise.update(STEP, input));
      expect(outcomes.filter(Boolean)).toEqual([]);
    }
    expect(exercise.done).toBe(0);
  });

  it('hides what has to be remembered with the first arrow, and shows it again after a mistake', () => {
    const exercise = create('class');
    const cue = () => (exercise.cue.kind === 'moves' ? exercise.cue : null);
    expect(cue()?.hidden).toBe(false);
    const [first, second] = cue()!.moves;
    play(exercise, 0.05, () => [first]);
    expect(cue()?.hidden).toBe(true);
    const wrong = (['left', 'right', 'jump'] as const).find((move) => move !== second)!;
    play(exercise, 0.05, () => []);
    expect(play(exercise, 0.05, () => [wrong]).outcomes).toEqual(['miss']);
    expect(cue()?.hidden).toBe(false);
  });

  it('writes the program in order, whatever side each line is on', () => {
    for (const seed of ['a', 'b', 'c']) {
      const { cue } = exerciseOf('code').create(seededRandom(seed));
      if (cue.kind !== 'choose') throw new Error('not a choice');
      expect(cue.options[cue.answer]).toBe(PROGRAM[0]);
    }
  });

  it('replays the same series after a wrong move', () => {
    const exercise = create('box-jumps');
    const series = () => (exercise.cue.kind === 'moves' ? [...exercise.cue.moves] : []);
    const before = series();
    const wrong = (['left', 'right', 'jump'] as const).find((move) => move !== before[0]) ?? 'left';
    expect(play(exercise, 0.1, () => [wrong]).outcomes[0]).toBe('miss');
    expect(series()).toEqual(before);
  });
});
