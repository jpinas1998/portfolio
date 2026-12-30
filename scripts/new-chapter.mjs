// npm run new:chapter -- open-source --after etreew
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const STEP = 10;

const template = (id) => `import { t } from '../../i18n/text';
import { defineChapter } from '../types';

export default defineChapter({
  id: '${id}',
  // A draft shows up in \`npm run dev\` and is never published. Delete this line when it is ready.
  draft: true,
  kind: 'work',
  name: t('Company or chapter', 'Empresa o capítulo'),
  role: t('Your role', 'Tu cargo'),
  period: t('2027 – Present', '2027 – hoy'),
  // The game goes from the oldest chapter to the newest.
  since: '2027-01',
  summary: t('One line about it.', 'Una línea sobre esto.'),
  stations: [
    {
      id: 'first-project',
      name: t('First project', 'Primer proyecto'),
      summary: t('What it is, in one line.', 'Qué es, en una línea.'),
      details: [t('What you did.', 'Qué hiciste.')],
      // Only technologies you really used, from src/content/skills.ts: stack: ['python'],
    },
  ],
  // Optional, and explained in docs/adding-a-chapter.md: theme, guide, wod, inGame; and in a station, exercise, highlight, prop.
});
`;

const numberOf = (file) => Number.parseInt(file, 10);

/** The number halfway to the next chapter, so that nobody has to rename files. */
export function pickNumber(files, after) {
  const numbers = files.map(numberOf);
  if (after === undefined) return Math.max(0, ...numbers) + STEP;
  const next = numbers.filter((number) => number > after).sort((a, b) => a - b)[0];
  if (next === undefined) return after + STEP;
  const middle = Math.floor((after + next) / 2);
  if (middle === after) throw new Error(`There is no room between ${after} and ${next}: rename one of the files.`);
  return middle;
}

export async function newChapter({ id, after, folder }) {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id ?? '')) throw new Error('Give it an id with lowercase letters, digits and hyphens: open-source');
  const files = (await readdir(folder)).filter((file) => file.endsWith('.ts')).sort();
  const ids = await Promise.all(
    files.map(async (file) => (await readFile(join(folder, file), 'utf8')).match(/^ {2}id: '([^']+)'/m)?.[1]),
  );
  if (ids.includes(id)) throw new Error(`There is already a chapter called "${id}".`);
  const previous = after === undefined ? undefined : files[ids.indexOf(after)];
  if (after !== undefined && !previous) throw new Error(`There is no chapter "${after}". There are: ${ids.join(', ')}.`);
  const number = pickNumber(files, previous && numberOf(previous));
  const file = join(folder, `${String(number).padStart(2, '0')}-${id}.ts`);
  await writeFile(file, template(id), { flag: 'wx' });
  return file;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [id, ...rest] = process.argv.slice(2);
  const at = rest.indexOf('--after');
  try {
    const file = await newChapter({ id, after: at < 0 ? undefined : rest[at + 1], folder: 'src/content/chapters' });
    console.log(`Created ${file}\nIt is a draft: see it with "npm run dev" and publish it by deleting "draft: true".`);
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
