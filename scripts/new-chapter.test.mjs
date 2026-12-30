import { execFile } from 'node:child_process';
import { cp, mkdtemp, readdir, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { newChapter, pickNumber } from './new-chapter.mjs';

const run = promisify(execFile);
const COPIED = ['src', 'public', 'scripts', 'index.html', 'package.json', 'vercel.json', 'vite.config.ts', 'tsconfig.json', 'tsconfig.app.json', 'tsconfig.node.json'];

/** Only what `types.ts` requires. */
const MINIMAL = `import { t } from '../../i18n/text';
import { defineChapter } from '../types';

export default defineChapter({
  id: 'side-job',
  kind: 'work',
  name: 'Side Job Inc',
  role: t('Builder', 'Constructor'),
  period: t('2027', '2027'),
  since: '2027',
  summary: t('A summary', 'Un resumen'),
  stations: [{ id: 'one', name: 'One', summary: t('One', 'Uno'), details: [t('Did one thing', 'Hizo una cosa')] }],
});
`;

describe('numbers of the files', () => {
  it('leaves room between two chapters', () => {
    expect(pickNumber(['10-a.ts', '20-b.ts', '30-c.ts'], 20)).toBe(25);
    expect(pickNumber(['10-a.ts', '20-b.ts'], 20)).toBe(30);
    expect(pickNumber(['10-a.ts', '20-b.ts'])).toBe(30);
    expect(() => pickNumber(['10-a.ts', '11-b.ts'], 10)).toThrow('no room');
  });
});

describe('a new chapter, in a copy of the project', () => {
  let copy;
  let chapters;

  beforeAll(async () => {
    copy = await mkdtemp(join(tmpdir(), 'new-chapter-'));
    chapters = join(copy, 'src/content/chapters');
    await Promise.all(COPIED.map((name) => cp(name, join(copy, name), { recursive: true })));
    await symlink(resolve('node_modules'), join(copy, 'node_modules'));
  });

  afterAll(() => rm(copy, { recursive: true, force: true }));

  it('is created as a draft after the one it is asked for', async () => {
    const file = await newChapter({ id: 'open-source', after: 'etreew', folder: chapters });
    expect(file).toBe(join(chapters, '25-open-source.ts'));
    const list = (await readdir(chapters)).sort();
    expect(list.indexOf('25-open-source.ts')).toBe(list.indexOf('20-etreew.ts') + 1);
    await expect(newChapter({ id: 'open-source', folder: chapters })).rejects.toThrow('already');
    await expect(newChapter({ id: 'other', after: 'nowhere', folder: chapters })).rejects.toThrow('etreew');
    await expect(newChapter({ id: 'Open Source', folder: chapters })).rejects.toThrow('lowercase');
  });

  it('is enough with its file: it compiles, passes the tests and is published, while the draft is not', async () => {
    await writeFile(join(chapters, '70-side-job.ts'), MINIMAL);
    const inCopy = (file, ...args) => run(process.execPath, [resolve('node_modules', file), ...args], { cwd: copy });
    const build = async () => {
      await inCopy('vite/bin/vite.js', 'build');
      await inCopy('vite/bin/vite.js', 'build', '--ssr', 'src/entry-server.tsx', '--outDir', 'dist-ssr');
      return run(process.execPath, ['scripts/prerender.mjs'], { cwd: copy });
    };
    const [{ stdout }] = await Promise.all([
      build(),
      inCopy('typescript/bin/tsc', '-p', 'tsconfig.app.json', '--noEmit'),
      inCopy('vitest/vitest.mjs', 'run', 'src/content', 'src/game/level/level.test.ts'),
    ]);
    // The game and its map show every chapter of this list.
    expect(stdout).toContain('etreew, side-job.');
    expect(stdout).not.toContain('open-source');
    const cv = await readFile(join(copy, 'dist/cv/index.html'), 'utf8');
    expect(cv).toContain('Side Job Inc');
    expect(cv).toContain('/play/side-job');
    expect(cv).not.toContain('Company or chapter');
  }, 120_000);
});
