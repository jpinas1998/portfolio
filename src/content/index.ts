import type { Chapter } from './types';

const modules = import.meta.glob<{ default: Chapter }>('./chapters/*.ts', { eager: true });

/** `100-` goes after `20-`, unlike in the alphabet. */
export const byNumber = (a: string, b: string): number => Number(a.match(/\d+/)) - Number(b.match(/\d+/));

/** Every file in `chapters/`, in the order of their numbers. Nothing else needs to know that a chapter exists. */
export const chapterFiles: readonly { file: string; chapter: Chapter }[] = Object.keys(modules)
  .sort(byNumber)
  .map((path) => ({ file: path.replace('./chapters/', ''), chapter: modules[path].default }));

/** `MODE` and not `PROD`: the latter depends on NODE_ENV, and a draft must not slip into any build. */
const showsDrafts = import.meta.env.MODE !== 'production';

export const chapters: readonly Chapter[] = chapterFiles
  .map(({ chapter }) => chapter)
  .filter((chapter) => showsDrafts || !chapter.draft);

/**
 * The game tells the story in the order it happened: the skills to warm up and then from the oldest chapter to today,
 * with the main project of each job at the end. The CV goes the other way round.
 */
export const journey = (list: readonly Chapter[]): Chapter[] =>
  list
    .filter(({ inGame }) => inGame !== false)
    .sort((a, b) => (a.since ?? '').localeCompare(b.since ?? ''))
    .map((chapter) => (chapter.kind === 'work' ? { ...chapter, stations: [...chapter.stations].reverse() } : chapter));

export const levels: readonly Chapter[] = journey(chapters);

/** The same journey with only the highlights: for whoever has half a minute. */
export const quickLevels: readonly Chapter[] = levels
  .map((chapter) => ({ ...chapter, stations: chapter.stations.filter(({ highlight }) => highlight) }))
  .filter(({ stations }) => stations.length);

/** Position of a chapter in a course; an unknown id opens the first one. */
export const levelIndex = (id: string | null | undefined, course = levels): number =>
  Math.max(0, course.findIndex((chapter) => chapter.id === id));

export { allSkills, uniqueSkills } from './skill-list';
export { QUICK, type Chapter, type Station } from './types';
