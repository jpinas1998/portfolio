import { describe, expect, it } from 'vitest';
import { bringThemes, themeOf } from '../art/themes';
import { buildCircuit } from '../game/circuit';
import { exerciseOf } from '../game/exercises/registry';
import { byNumber, chapterFiles, chapters, journey, levels, QUICK, quickLevels } from '.';
import { profile, readPhone } from './profile';
import type { Chapter } from './types';
import { say, t } from '../i18n/text';
import { validateChapters } from './validate';

const chapter = (extra: Partial<Chapter> = {}): Chapter => ({
  id: 'new-job',
  kind: 'work',
  name: 'New job',
  role: t('Role', 'Cargo'),
  period: t('2030', '2030'),
  since: '2030',
  summary: t('Summary', 'Resumen'),
  stations: [{ id: 'one', name: 'One', summary: t('One', 'Uno'), details: [t('One', 'Uno')] }],
  ...extra,
});

describe('chapter validation', () => {
  it('accepts every chapter of the site and one with only the required fields', () => {
    expect(validateChapters(chapterFiles)).toEqual([]);
    expect(validateChapters([{ file: '15-new-job.ts', chapter: chapter() }])).toEqual([]);
  });

  it.each([
    ['a repeated id', '20-b.ts › id', [chapter(), chapter()]],
    ['no start date', '10-a.ts › since', [chapter({ since: undefined })]],
    ['a start date that is not one', '10-a.ts › since', [chapter({ since: 'Nov 2030' })]],
    ['no stations', '10-a.ts › stations', [chapter({ stations: [] })]],
    ['an empty translation', '10-a.ts › summary.es', [chapter({ summary: t('Summary', ' ') })]],
    ['the id of the quick course (0007, CA-5)', '10-a.ts › id', [chapter({ id: QUICK })]],
    ['an id that would break the address', '10-a.ts › id', [chapter({ id: 'New Job' })]],
    [
      'a link without a name',
      '10-a.ts › stations[0].links[0].label.es',
      [chapter({ stations: [{ id: 'one', name: 'One', summary: t('One', 'Uno'), details: [t('One', 'Uno')], links: [{ label: t('Site', ''), href: 'https://example.com' }] }] })],
    ],
    [
      'an empty translation in a detail',
      '10-a.ts › stations[0].details[1].en',
      [chapter({ stations: [{ id: 'one', name: 'One', summary: t('One', 'Uno'), details: [t('One', 'Uno'), t('', 'Dos')] }] })],
    ],
  ])('names the file and the field with %s', (_, place, list) => {
    const files = list.map((item, index) => ({ file: ['10-a.ts', '20-b.ts'][index], chapter: item }));
    expect(validateChapters(files).join('\n')).toContain(place);
  });

  it('asks for a number in the file name', () => {
    expect(validateChapters([{ file: 'new-job.ts', chapter: chapter() }])[0]).toContain('new-job.ts › file name');
  });
});

describe('published content', () => {
  it('is in the order of the numbers of the files', () => {
    expect(['./chapters/100-c.ts', './chapters/20-b.ts', './chapters/5-a.ts'].sort(byNumber).map((path) => path.at(-4))).toEqual(['a', 'b', 'c']);
  });

  it('goes in the game from the oldest chapter to today, and the main project of each job at the end (CA-16)', () => {
    expect(levels[0].kind).toBe('skills');
    const dates = levels.slice(1).map(({ since }) => since ?? '');
    expect(dates).toEqual([...dates].sort());
    const last = levels[levels.length - 1];
    const written = chapters.find(({ id }) => id === last.id)!;
    expect(last.stations.at(-1)).toBe(written.stations[0]);
  });

  it('has a quick course of three or four jobs with one highlight each, and no control twice in a row (0007, CA-3)', () => {
    expect(quickLevels.length).toBeGreaterThanOrEqual(3);
    expect(quickLevels.length).toBeLessThanOrEqual(4);
    for (const { id, kind, stations } of quickLevels) expect([kind, stations.length], id).toEqual(['work', 1]);
    const controls = buildCircuit(quickLevels).map(({ exercise }) => exerciseOf(exercise).control);
    controls.forEach((control, at) => expect(control).not.toBe(controls[at - 1]));
  });

  it('has a place drawn for every chapter once they have all arrived', async () => {
    await bringThemes();
    for (const { id, theme } of levels) expect(themeOf(theme), id).toBeDefined();
  });

  it('leaves the order of the CV as it is written', () => {
    const before = JSON.stringify(chapters);
    journey(chapters);
    expect(JSON.stringify(chapters)).toBe(before);
  });

  it('finds the place of a new chapter by its date', () => {
    const ids = journey([...chapters, chapter({ since: '2019-05' })]).map(({ id }) => id);
    expect(ids.indexOf('new-job')).toBe(2);
  });

  it('does not repeat a drawing', () => {
    const props = chapters.flatMap(({ stations }) => stations.flatMap(({ prop }) => prop ?? []));
    expect(new Set(props).size).toBe(props.length);
  });

  it('says each project in fourteen words at most: they are read while training', () => {
    for (const { stations } of levels) {
      for (const { id, summary } of stations) {
        for (const lang of ['en', 'es'] as const) expect(say(summary, lang).split(' ').length, id).toBeLessThanOrEqual(14);
      }
    }
  });

  it('keeps the chapters that are not part of the game out of it', () => {
    expect(levels.every(({ inGame }) => inGame !== false)).toBe(true);
  });

  it('keeps the phone number out of the data that ends up in the pages', () => {
    expect(JSON.stringify([profile, chapters]).replace(/\D/g, '')).not.toContain(readPhone().replace(/\D/g, '').slice(2));
  });
});
