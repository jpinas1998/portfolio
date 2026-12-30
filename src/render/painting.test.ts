import { describe, expect, it } from 'vitest';
import { levels } from '../content';
import { Input } from '../engine/input';
import { STEP } from '../engine/loop';
import { seededRandom } from '../engine/random';
import { Course } from '../game/course';
import { exerciseOf } from '../game/exercises/registry';
import { SaveFile } from '../game/save';
import { ACHIEVEMENT_IDS } from '../game/score';
import type { Brush } from './brush';
import { drawGear, type Gear } from './gear';
import { HeroPainter } from './hero';

/** Writes down the names of the drawings instead of painting them. */
function notebook() {
  const names: string[] = [];
  const brush = { draw: (name: string) => names.push(name), shadow: () => undefined } as unknown as Brush;
  return { brush, names };
}

const start = () => new Course({ levels, save: new SaveFile(null, ACHIEVEMENT_IDS), level: 0, emit: () => undefined }).world;

describe('the Monolith that takes the balls', () => {
  it('gets each crack when the ball arrives, and never loses one', () => {
    const { brush, names } = notebook();
    const { spot } = start();
    const exercise = exerciseOf('wall-ball').create(seededRandom('test'));
    const input = new Input();
    for (let time = 0; exercise.done < exercise.total && time < 10; time += STEP) {
      const { cue } = exercise;
      input.hold(cue.kind === 'fill' && cue.level < (cue.from + cue.to) / 2 ? ['act'] : []);
      exercise.update(STEP, input);
      input.endStep();
      const place = { ...spot, stop: { ...spot.stop, exercise: 'wall-ball' as const } };
      drawGear({ brush, spot: place, x: 0, y: 0, figure: null, moment: exercise.motion, done: exercise.done, time, skills: [], boss: null, round: 0, here: time, calm: false } satisfies Gear, 'behind');
    }
    const cracks = names.filter((name) => name.startsWith('monolith/')).map((name) => Number(name.split('/')[1]));
    expect(cracks[0]).toBe(0);
    expect(cracks).toEqual([...cracks].sort((a, b) => a - b));
    expect(new Set(cracks)).toEqual(new Set([0, 1, 2]));
  });
});

describe('the character', () => {
  it('does not stay crouched in a world for a jump of the one before', () => {
    const { brush, names } = notebook();
    const hero = new HeroPainter(brush, false);
    const before = start();
    const { ground } = before.player;
    const at = (world: typeof before, time: number, on: typeof ground) => {
      Object.assign(world, { time });
      Object.assign(world.player, { ground: on, vx: 0 });
      names.length = 0;
      hero.draw(world, 'joaquin', [], 1);
      return names.join(' ');
    };
    const floor = ground ?? before.level.blocks[0];
    at(before, 39.9, null);
    expect(at(before, 40, floor)).toContain('/land/');
    expect(at(start(), 5, floor)).toContain('/idle/');
  });
});
