import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { advance, arrive, play, problems, saveProgress, snapshot, train } from './support';

const run = { result: 'done', time: 4, reps: 20, noReps: 0, path: [], marks: [] };
const QUICK = ['havana/cola-cu', 'kods/cost-model', 'itmx/carbonquota', 'etreew/voltia'];

/** The quick course with only the boss left. */
const nearlyDone = { quick: { whole: true, stops: Object.fromEntries(QUICK.slice(0, 3).map((key) => [key, run])) }, stops: { 'warm-up/python': run } };

async function beatTheBoss(page: Page, lang = ''): Promise<void> {
  await play(page, `${lang}/play/quick`);
  let state = await snapshot(page);
  while (state.phase !== 'over') state = await train(page);
  await askForResult(page);
}

/** The first moment of a project does not count: nobody has seen it yet. */
const askForResult = (page: Page): Promise<void> =>
  expect(async () => {
    await page.keyboard.press('ArrowRight', { delay: 60 });
    await expect(page.getByRole('dialog')).toBeVisible({ timeout: 400 });
  }).toPass({ timeout: 8000 });

/** Width and height, as they are written in the file. */
const sizeOf = (png: Buffer) => [png.toString('latin1', 1, 4), png.readUInt32BE(16), png.readUInt32BE(20)];

for (const [lang, save, publish, whole] of [
  ['', 'Save image', 'Post on LinkedIn', 'Play the whole journey'],
  ['/es', 'Guardar imagen', 'Publicar en LinkedIn', 'Jugar el viaje entero'],
] as const) {
  test(`the result is a picture to keep, and leads to the whole journey, in ${lang || 'English'} (0007, CA-1 and CA-13)`, async ({ page }) => {
    await saveProgress(page, nearlyDone);
    await beatTheBoss(page, lang);
    const dialog = page.getByRole('dialog');
    const picture = dialog.getByRole('img');
    await expect(picture).toBeVisible();
    expect(await picture.evaluate((image: HTMLImageElement) => [image.naturalWidth, image.naturalHeight])).toEqual([1200, 630]);
    await expect(picture).toHaveAttribute('alt', /Games, 0:\d\d, \d+ kg/);
    expect(await problems(page)).toEqual([]);
    const [download] = await Promise.all([page.waitForEvent('download'), dialog.getByRole('link', { name: save }).click()]);
    expect(download.suggestedFilename()).toBe('joaquin-pina-wod.png');
    expect(sizeOf(await readFile(await download.path()))).toEqual(['PNG', 1200, 630]);
    const link = new URL((await dialog.getByRole('link', { name: publish }).getAttribute('href'))!);
    expect(link.origin + link.pathname).toBe('https://www.linkedin.com/sharing/share-offsite/');
    expect(link.searchParams.get('url')).toMatch(lang ? /^https:.*\/es$/ : /^https:[^?]*$/);
    // The whole one goes on where it was.
    await dialog.getByRole('button', { name: whole }).click();
    await expect(page).toHaveURL(new RegExp(`${lang}/play/warm-up`));
    await expect.poll(async () => (await snapshot(page)).quick).toBe(false);
    const { results, stop } = await snapshot(page);
    expect([results.filter(Boolean).length, stop]).toEqual([1, 1]);
    await page.goto(lang || '/');
    await expect(page.getByRole('link', { name: lang ? 'Seguir jugando' : 'Keep playing' })).toBeVisible();
  });
}

test('sharing hands over the picture and the words, or copies the words (0007, CA-2)', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.addInitScript(() => {
    // A computer without a menu to share.
    Object.assign(window, { sent: [] });
    Object.defineProperty(navigator, 'share', { configurable: true, value: undefined });
  });
  await saveProgress(page, nearlyDone);
  await beatTheBoss(page);
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('img')).toBeVisible();
  await dialog.getByRole('button', { name: 'Share' }).click();
  await expect(dialog.getByRole('button', { name: 'Copied' })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/Joaquín Pina Socorro: Games, 0:\d\d, \d+ kg\. https:\/\//);

  const sent = await page.evaluate(async () => {
    const list: { text?: string; files?: { name: string; type: string; size: number }[] }[] = [];
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true });
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: ({ text, files }: ShareData) => {
        list.push({ text, files: files?.map(({ name, type, size }) => ({ name, type, size })) });
        return Promise.resolve();
      },
    });
    [...document.querySelectorAll<HTMLButtonElement>('dialog button')].find(({ textContent }) => textContent === 'Copied')?.click();
    await new Promise((resolve) => setTimeout(resolve, 100));
    return list;
  });
  expect(sent).toHaveLength(1);
  expect(sent[0].text).toContain('https://');
  expect(sent[0].files).toEqual([expect.objectContaining({ name: 'joaquin-pina-wod.png', type: 'image/png' })]);
});

test('the best time runs again beside the player, and each project tells how far it is (0007, CA-15)', async ({ page }) => {
  test.setTimeout(90_000);
  await play(page, '/play/quick');
  let state = await snapshot(page);
  expect([state.stops.map(({ key }) => key), state.ghost]).toEqual([QUICK, null]);
  while (state.phase !== 'over') state = await advance(page);
  expect(state.seconds).toBeLessThan(30);
  await expect(page.locator('.card .gap')).toBeHidden();
  await askForResult(page);
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('Your first best time');
  await dialog.getByRole('button', { name: 'Play again' }).click();
  await expect(dialog).toBeHidden();
  expect((await snapshot(page)).ghost).not.toBeNull();
  await arrive(page);
  state = await train(page);
  expect(state.gap).not.toBeNull();
  await expect(page.locator('.card .gap')).toContainText(/best time$/);
});
