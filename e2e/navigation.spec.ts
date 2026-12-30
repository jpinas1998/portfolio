import { expect, test } from '@playwright/test';
import { advance, arrive, play, saveAllBut, saveProgress, snapshot } from './support';

test('"Play this chapter" in the CV changes the chapter of a game that was waiting', async ({ page }) => {
  await play(page);
  await page.getByRole('button', { name: 'CV', exact: true }).click();
  await page.locator('#etreew').getByRole('link', { name: 'Play this chapter' }).click();
  await expect.poll(async () => (await snapshot(page)).chapter).toBe('etreew');
  await expect(page).toHaveURL(/\/play\/etreew/);
  // Back in the CV, its button still leads to the game that was waiting, and not out of the site.
  await page.goBack();
  await expect(page).toHaveURL('/cv');
  await page.getByRole('button', { name: 'Back to the game' }).click();
  await expect(page).toHaveURL(/\/play\/warm-up/);
  await expect.poll(async () => (await snapshot(page)).chapter).toBe('warm-up');
});

test('a CV opened from a link does not offer a game that never was', async ({ page }) => {
  await page.goto('/cv');
  await page.locator('#etreew').getByRole('link', { name: 'Play this chapter' }).click();
  await expect(page.locator('.hud-clock')).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('link', { name: 'Home' })).toBeVisible();
});

test('the terminal takes to the CV, and it is not there when coming back', async ({ page }) => {
  await play(page);
  await page.keyboard.press('`');
  await page.getByRole('dialog').getByRole('textbox').fill('cv');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/cv');
  await page.goBack();
  await expect(page.locator('.hud-clock')).toBeVisible();
  await expect(page.getByRole('dialog')).toBeHidden();
  // The clock starts with the first step.
  const { time } = await snapshot(page);
  await page.keyboard.press('ArrowRight', { delay: 100 });
  await expect.poll(async () => (await snapshot(page)).time).toBeGreaterThan(time);
});

test('reloading with a panel open leaves no trace of it', async ({ page }) => {
  await play(page, '/play/etreew');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.reload();
  await expect(page.locator('.hud-clock')).toBeVisible();
  await expect(page.getByRole('dialog')).toBeHidden();
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await page.goBack();
  await expect(page.getByRole('dialog')).toBeHidden();
  await page.goForward();
  await page.waitForTimeout(300);
  await expect(page.getByRole('dialog')).toBeHidden();
  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
});

test('"back" on the home page closes the terminal', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Terminal' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.getByRole('link', { name: 'Play my career' })).toBeVisible();
});

test('reloading in the middle loses nothing, and goes on in the first stop to do', async ({ page }) => {
  await play(page);
  await advance(page);
  await arrive(page);
  await page.reload();
  await page.waitForFunction(() => 'backendWod' in window);
  const { stop, results, phase } = await snapshot(page);
  expect([stop, results[0], phase]).toEqual([1, 'done', 'run']);
});

test('the address of a finished chapter goes to what is left, and only choosing it plays it again', async ({ page }) => {
  const stops = await saveAllBut(page, (key) => key.startsWith('etreew/'));
  const left = stops.findIndex(({ key }) => key.startsWith('etreew/'));
  await play(page, '/play/warm-up');
  expect((await snapshot(page)).stop).toBe(left);
  await expect(page).toHaveURL(/\/play\/etreew/);

  await page.keyboard.press('KeyP');
  await page.getByRole('button', { name: 'Play it again' }).first().click();
  expect((await snapshot(page)).results[0]).toBe('done');
  await page.getByRole('button', { name: /Sure/ }).click();
  await expect(page).toHaveURL(/\/play\/warm-up/);
  const { stop, results } = await snapshot(page);
  expect([stop, results.filter(Boolean).length]).toEqual([0, stops.length - 3 - stops.filter(({ key }) => key.startsWith('etreew/')).length]);
});

test('from the last stop it goes back to the one that was left behind, and then shows the result', async ({ page }) => {
  const stops = await saveAllBut(page, (_, index, count) => index === 0 || index === count - 1);
  const last = stops[stops.length - 1].key.split('/')[0];
  await play(page, `/play/${last}`);
  expect((await snapshot(page)).stop).toBe(stops.length - 1);
  expect((await advance(page)).stop).toBe(0);
  await expect(page).toHaveURL(/\/play\/warm-up/);
  await advance(page);
  await page.getByRole('button', { name: 'See the result' }).click();
  const dialog = page.getByRole('dialog', { name: 'Workout complete' });
  await expect(dialog).toBeVisible();

  // However it is closed, the last text stays and the result can be opened again.
  await page.goBack();
  await expect(dialog).toBeHidden();
  await expect(page.locator('.card')).toContainText('Python engine');
  await page.getByRole('button', { name: 'See the result' }).click();
  await dialog.getByRole('button', { name: 'Data rack' }).click();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Play again' }).click();
  await expect.poll(async () => (await snapshot(page)).results.filter(Boolean).length).toBe(0);
});

test('with everything done, reloading shows the result', async ({ page }) => {
  await saveAllBut(page, () => false);
  await play(page, '/play/etreew');
  await expect(page.getByRole('dialog', { name: 'Workout complete' })).toBeVisible();
});

test('whoever played the long levels keeps the look and the achievements, and starts the circuit', async ({ page }) => {
  await saveProgress(page, {
    version: 2,
    runs: { 'warm-up': { time: 41.5, reps: 100, noReps: 1, gate: 'done', cleared: true, taken: ['plate-python'] } },
    read: { 'warm-up': ['python'] },
    achievements: ['reader', 'monolith'],
    skin: 'professor',
  });
  await play(page);
  const { results, kg } = await snapshot(page);
  expect([results.filter(Boolean).length, kg]).toEqual([0, 20]);
  await page.keyboard.press('KeyP');
  await page.getByRole('tab', { name: 'Settings' }).click();
  await expect(page.getByRole('radio', { name: /Professor/ })).toBeChecked();
});

test('two tabs do not undo what the other one saved', async ({ context, page }) => {
  await play(page);
  const other = await context.newPage();
  await play(other);
  await advance(other);
  await other.evaluate(() => window.dispatchEvent(new Event('blur')));
  await expect.poll(async () => (await snapshot(page)).results[0]).toBe('done');
  expect((await snapshot(page)).stop).toBe(1);
  await page.close({ runBeforeUnload: true });
  const saved = await other.evaluate(() => localStorage.getItem('backend-wod-save') ?? '');
  expect(Object.values(JSON.parse(saved).stops)[0]).toMatchObject({ result: 'done' });
});

test('a wrong address in Spanish is answered in Spanish, with no errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/es/nada');
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  await expect(page.getByRole('link', { name: 'Leer el CV' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('the quick course keeps its address, and waits under the CV (0007, CA-6 and CA-14)', async ({ page }) => {
  await page.goto('/es');
  await page.getByRole('link', { name: /^Jugar en 30/ }).click();
  await expect(page).toHaveURL(/\/es\/play\/quick$/);
  await play(page, '/es/play/quick');
  expect((await snapshot(page)).stops).toHaveLength(4);
  const next = await advance(page);
  expect([next.stop, next.quick]).toEqual([1, true]);
  await page.getByRole('button', { name: 'Pausa', exact: true }).click();
  await page.getByRole('tab', { name: 'Ajustes' }).click();
  await page.getByRole('link', { name: 'English' }).click();
  await expect(page).toHaveURL(/\/play\/quick\?debug$/);
  await page.getByRole('button', { name: 'Read the CV' }).click();
  await expect(page).toHaveURL(/\/cv$/);
  await page.getByRole('button', { name: 'Back to the game' }).click();
  await expect(page).toHaveURL(/\/play\/quick\?debug$/);
  expect(await snapshot(page)).toMatchObject({ stop: 1, quick: true });

  // Nothing done in the whole one yet.
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Play my career' })).toBeVisible();
});

test('going back to the CV while the game is still coming stays in the CV', async ({ page }) => {
  let free = () => {};
  const held = new Promise<void>((resolve) => (free = resolve));
  await page.route(/assets\/havana.*\.js$/, async (route) => {
    await held;
    await route.continue();
  });
  await page.goto('/cv');
  await page.locator('#havana').getByRole('link', { name: 'Play this chapter' }).click();
  await expect(page.locator('main.play')).toBeAttached();
  await page.goBack();
  await expect(page).toHaveURL(/\/cv$/);
  // The game gives up waiting for its place, and begins underneath.
  await expect(page.locator('.hud-clock')).toBeAttached();
  free();
  await expect(page).toHaveURL(/\/cv$/);
  await expect(page.getByRole('heading', { name: 'Experience' })).toBeVisible();
});

test('from the quick course, asking for a chapter goes to the whole one (0007, CA-14)', async ({ page }) => {
  await play(page, '/play/quick');
  await page.keyboard.press('`');
  const line = page.getByRole('dialog').getByRole('textbox');
  await line.fill('play kods');
  await line.press('Enter');
  await expect(page).toHaveURL(/\/play\/kods/);
  await expect.poll(() => snapshot(page)).toMatchObject({ quick: false, chapter: 'kods' });
  await page.keyboard.press('`');
  await line.fill('play quick');
  await line.press('Enter');
  await expect(page).toHaveURL(/\/play\/quick/);
  await expect.poll(() => snapshot(page)).toMatchObject({ quick: true, chapter: 'havana' });
});
