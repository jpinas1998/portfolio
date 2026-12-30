import type { Chapter, Station } from './types';
import type { SkillId } from './skills';

export const uniqueSkills = (stations: readonly Station[]): SkillId[] => [
  ...new Set(stations.flatMap((station) => station.stack ?? [])),
];

export const allSkills = (chapters: readonly Chapter[]): SkillId[] =>
  uniqueSkills(chapters.flatMap((chapter) => chapter.stations));
