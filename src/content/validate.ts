import { LANGS, type Copy } from '../i18n/text';
import { QUICK, type Chapter } from './types';

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const SINCE = /^\d{4}(-(0[1-9]|1[0-2]))?$/;

/** Problems a type cannot catch, each one naming the file and the field to fix. */
export function validateChapters(files: readonly { file: string; chapter: Chapter }[]): string[] {
  const problems: string[] = [];
  const chapterIds = new Map<string, string>();

  for (const { file, chapter } of files) {
    const report = (field: string, message: string) => problems.push(`${file} › ${field}: ${message}`);
    const checkCopy = (field: string, copy: Copy | undefined) => {
      if (copy === undefined) return;
      if (typeof copy === 'string') {
        if (!copy.trim()) report(field, 'is empty');
        return;
      }
      for (const lang of LANGS) if (!copy[lang]?.trim()) report(`${field}.${lang}`, 'has no translation');
    };

    if (!/^\d+-/.test(file)) report('file name', 'has to start with a number, like `15-new-job.ts`');
    if (!SLUG.test(chapter.id)) report('id', `"${chapter.id}" can only have lowercase letters, digits and hyphens`);
    if (chapter.id === QUICK) report('id', `"${QUICK}" is the address of the quick course`);
    const twin = chapterIds.get(chapter.id);
    if (twin) report('id', `"${chapter.id}" is already used in ${twin}`);
    chapterIds.set(chapter.id, file);

    checkCopy('name', chapter.name);
    checkCopy('role', chapter.role);
    checkCopy('period', chapter.period);
    checkCopy('summary', chapter.summary);
    checkCopy('wod', chapter.wod);
    if (chapter.kind !== 'skills' && !SINCE.test(chapter.since ?? '')) report('since', 'has to say when it started, like `2024-11` or `2018`');
    if (!chapter.stations.length) report('stations', 'needs at least one');

    const stationIds = new Set<string>();
    chapter.stations.forEach((station, index) => {
      const at = `stations[${index}]`;
      if (!SLUG.test(station.id)) report(`${at}.id`, `"${station.id}" can only have lowercase letters, digits and hyphens`);
      if (stationIds.has(station.id)) report(`${at}.id`, `"${station.id}" is repeated in this chapter`);
      stationIds.add(station.id);
      checkCopy(`${at}.name`, station.name);
      checkCopy(`${at}.summary`, station.summary);
      checkCopy(`${at}.org`, station.org);
      checkCopy(`${at}.role`, station.role);
      checkCopy(`${at}.place`, station.place);
      checkCopy(`${at}.period`, station.period);
      station.wins?.forEach((win, item) => checkCopy(`${at}.wins[${item}]`, win));
      if (!station.details.length) report(`${at}.details`, 'needs at least one line');
      station.details.forEach((detail, item) => checkCopy(`${at}.details[${item}]`, detail));
      station.links?.forEach(({ label }, item) => checkCopy(`${at}.links[${item}].label`, label));
    });
  }
  return problems;
}
