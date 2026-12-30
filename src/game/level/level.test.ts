import { describe, expect, it } from 'vitest';
import { levels } from '../../content';
import type { Chapter, Station } from '../../content/types';
import { t } from '../../i18n/text';
import { buildCircuit } from '../circuit';
import { EXERCISES, exerciseOf } from '../exercises/registry';
import { buildLevel } from './build';
import { ENCOUNTERS, meetings, type Encounter } from './encounters';

const station = (id: string): Station => ({ id, name: id, summary: t('One', 'Uno'), details: [t('One', 'Uno')] });
const plain = (id: string, stations = 3): Chapter => ({
  id,
  kind: 'work',
  name: id,
  role: t('Role', 'Cargo'),
  period: t('2030', '2030'),
  summary: t('Summary', 'Resumen'),
  stations: Array.from({ length: stations }, (_, index) => station(`s${index}`)),
});

const controls = (chapters: readonly Chapter[]) => buildCircuit(chapters).map(({ exercise }) => exerciseOf(exercise).control);
const repeated = (list: readonly string[]) => list.filter((item, index) => item === list[index - 1]);

describe('the movements of the circuit (CA-4)', () => {
  it('never repeats one while there are some left', () => {
    const ids = buildCircuit(levels).map(({ exercise }) => exercise);
    expect(new Set(ids).size).toBe(Math.min(ids.length, Object.keys(EXERCISES).length));
  });

  it('never plays two stops in a row the same way', () => {
    expect(repeated(controls(levels))).toEqual([]);
  });

  it('gives a movement to every station of a new chapter, wherever it goes (CA-11)', () => {
    for (let place = 0; place <= levels.length; place += 1) {
      const chapters = [...levels.slice(0, place), plain('new', 4), ...levels.slice(place)];
      const circuit = buildCircuit(chapters);
      expect(repeated(controls(chapters)), `at ${place}`).toEqual([]);
      for (const { station: own, exercise } of circuit) {
        if (own.exercise) expect(exercise).toBe(own.exercise);
        else expect(exerciseOf(exercise).special).toBeFalsy();
      }
    }
  });
});

const circuit = buildCircuit(levels);
const lead = (encounter: Encounter | null) => encounter?.[0][0];

describe('what is met between two stops (CA-20)', () => {
  it('is something new in every run, but the first one, which is clear', () => {
    const [first, ...others] = circuit.map(({ encounter }) => encounter);
    expect(first).toBeNull();
    expect(others.every(Boolean)).toBe(true);
    expect(new Set(others).size).toBe(Math.min(others.length, ENCOUNTERS.length + 1));
    expect(new Set(ENCOUNTERS.map((encounter) => JSON.stringify(encounter))).size).toBe(ENCOUNTERS.length);
  });

  it('never has the same one in the lead twice in a row, however many stops there are', () => {
    for (let stops = 1; stops < 60; stops += 1) {
      const met = meetings(stops);
      expect(met).toHaveLength(stops);
      expect(repeated(met.map((encounter) => lead(encounter) ?? 'nobody')), `${stops} stops`).toEqual([]);
    }
  });

  it('always has somebody alive who moves, in sight from the start and before the place to train', () => {
    levels.forEach((_, chapter) => {
      const { enemies, springs, spots } = buildLevel(circuit.filter(({ level }) => level === chapter));
      spots.forEach(({ stop, from, x }, at) => {
        const own = enemies.filter((enemy) => enemy.at === at);
        if (!stop.encounter) return expect(own).toEqual([]);
        expect(own.some(({ kind }) => kind !== 'legacy'), stop.key).toBe(true);
        expect(own.some((enemy) => Math.abs(enemy.x - from) < 240), stop.key).toBe(true);
        for (const thing of [...own, ...springs.filter((spring) => spring.x > from && spring.x < x)]) expect(thing.x).toBeLessThan(x - 20);
      });
    });
  });
});

describe('a chapter in the game', () => {
  const build = (chapter: Chapter) => buildLevel(buildCircuit([chapter]));

  it('is always the same', () => {
    expect(build(plain('a'))).toEqual(build(plain('a')));
  });

  it('has a run, a place to train and a barrier for each station, one after the other', () => {
    const { spots, width } = build(plain('a', 5));
    const marks = spots.flatMap(({ from, x, propX, barrier }) => [from, x, propX, barrier]);
    expect(spots).toHaveLength(5);
    expect(marks).toEqual([...marks].sort((a, b) => a - b));
    expect(marks.at(-1)).toBeLessThan(width);
  });

  it('hides the crate only in the last run of the whole circuit', () => {
    const crates = levels.map((_, chapter) => buildLevel(circuit.filter(({ level }) => level === chapter)).crate);
    expect(crates.map(Boolean)).toEqual(levels.map((_, chapter) => chapter === levels.length - 1));
  });
});
