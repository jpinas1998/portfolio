import { expect, test } from '@playwright/test';
import { advance, arrive, play, saveAllBut, snapshot, train, trip, type Snapshot } from './support';

test('a stop does not let anybody through until its text is uncovered, and the bar tells what is left', async ({ page }) => {
  await play(page);
  const marks = (state: string) => page.locator(`.progress i[data-state="${state}"]`).count();
  const hidden = page.locator('.sign [data-hidden="true"]');
  const { stops } = await snapshot(page);
  expect(await page.locator('.progress i').count()).toBe(stops.length);
  await expect(page.locator('.hud-progress')).toContainText(`${stops.length} to go`);
  await expect(page.locator('.sign')).toContainText('From Havana to today');
  // What to do can be read while running.
  await page.keyboard.down('ArrowRight');
  await expect(page.locator('.order')).toContainText('Double-unders');
  await page.keyboard.up('ArrowRight');

  await arrive(page);
  await expect(page.locator('.sign')).toContainText('Python engine');
  const covered = await hidden.count();
  expect(covered).toBeGreaterThan(0);
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(700);
  await page.keyboard.up('ArrowRight');
  expect(await snapshot(page)).toMatchObject({ stop: 0, phase: 'train' });

  await train(page, 2);
  expect(await hidden.count()).toBeLessThan(covered);
  expect([await marks('current'), await marks('done')]).toEqual([1, 0]);
  await expect(page.locator('.sign')).toContainText(/reps? to go/i);
  await train(page);
  await expect(page.locator('.hud-progress')).toContainText(`${stops.length - 1} to go`);
  expect(await marks('done')).toBe(1);
  expect((await snapshot(page)).kg).toBeGreaterThan(20);
  await expect(page.locator('.card')).toContainText('My primary backend stack.');
  expect(await advance(page)).toMatchObject({ stop: 1, phase: 'run' });
  expect([await marks('current'), await marks('done')]).toEqual([1, 1]);
});

test('on arrival somebody shows the movement once, and then it waits for the player with neither clock nor bugs in a hurry', async ({ page }) => {
  await play(page);
  const { time, swarm } = await arrive(page);
  await expect(page.locator('.order')).toContainText('Double-unders');
  await expect(page.locator('.order')).toContainText('1/20');
  const seen = await page.evaluate(
    () =>
      new Promise<string[]>((resolve) => {
        const game = (window as unknown as { backendWod: { state(): Snapshot } }).backendWod;
        const keys = new Set<string>();
        const start = performance.now();
        const look = () => {
          for (const key of game.state().demo ?? []) keys.add(key);
          if (performance.now() - start < 3000) requestAnimationFrame(look);
          else resolve([...keys]);
        };
        look();
      }),
  );
  expect(seen).toEqual(['act']);
  // Shown once: now it is for the player.
  expect(await snapshot(page)).toMatchObject({ waiting: true, demo: null, done: 0, time, swarm });
  await page.keyboard.press('KeyE', { delay: 50 });
  expect(await snapshot(page)).toMatchObject({ waiting: false, done: 0 });
  await expect.poll(async () => (await snapshot(page)).time).toBeGreaterThan(time);
});

test('once finished, the whole project is there for as long as the player wants, with the clock stopped', async ({ page }) => {
  await play(page);
  await arrive(page);
  const { time } = await train(page);
  const card = page.getByRole('region', { name: 'Python engine' });
  for (const text of ['Done!', 'Double-unders', 'My primary backend stack.', 'Used here', 'Python', 'Go on']) await expect(card).toContainText(text);
  expect(await card.locator('.card-details li').count()).toBeGreaterThan(0);
  await expect(page.locator('.sign')).toHaveCount(0);
  // Neither by itself nor with the keys of the workout.
  for (const key of ['KeyE', 'Space', 'ArrowLeft']) await page.keyboard.press(key, { delay: 60 });
  await page.waitForTimeout(3000);
  expect(await snapshot(page)).toMatchObject({ stop: 0, phase: 'read', time });
  await page.keyboard.press('ArrowRight', { delay: 60 });
  await expect.poll(async () => (await snapshot(page)).stop).toBe(1);

  await arrive(page);
  await train(page);
  await page.getByRole('button', { name: 'Go on' }).click();
  await expect.poll(async () => (await snapshot(page)).stop).toBe(2);
  await expect(page.locator('.card')).toHaveCount(0);
});

test('nothing is cut on the way: a short run to the next stop, and under an arch to the next chapter', async ({ page }) => {
  await saveAllBut(page, (key) => key === 'warm-up/data' || key === 'warm-up/cloud' || key.startsWith('etreew/'));
  await play(page);
  const [toStop] = await Promise.all([trip(page), advance(page)]);
  expect(toStop.seconds).toBeLessThanOrEqual(0.65);
  expect(toStop.jump).toBeLessThan(60);

  const [toChapter] = await Promise.all([trip(page), advance(page)]);
  expect(toChapter.coming).toBe('etreew');
  expect(toChapter.seconds).toBeLessThanOrEqual(2);
  expect(toChapter.jump).toBeLessThan(60);
  await expect(page.locator('.hud-chapter')).toContainText('Etreew');
  await expect(page.locator('.hud-chapter')).toContainText('Software engineer');
});

test('every repetition sends a bug flying, and whoever stands still is bitten and loses nothing', async ({ page }) => {
  await play(page);
  const { swarm, total } = await arrive(page);
  expect(swarm).toBe(total);
  const { done, swarm: left } = await train(page, 1);
  expect([done, left]).toEqual([1, total - 1]);
  await page.waitForTimeout(5000);
  expect(await snapshot(page)).toMatchObject({ done: 1, swarm: total - 1, phase: 'train' });
  expect((await train(page)).swarm).toBe(0);
});

test('whoever cannot do a movement skips it after 8 s, with the keyboard too, and the text is read all the same', async ({ page }) => {
  await play(page);
  await arrive(page);
  const skip = page.getByRole('button', { name: 'Skip' });
  await page.waitForTimeout(6500);
  await expect(skip).toBeHidden();
  await expect(skip).toBeVisible({ timeout: 4000 });
  expect(await page.evaluate(() => document.activeElement?.tagName)).toBe('BODY');
  await skip.focus();
  await page.keyboard.press('Enter');
  const { results, phase, kg } = await snapshot(page);
  expect([results[0], phase, kg]).toEqual(['scaled', 'read', 20]);
  await expect(page.locator('.progress i[data-state="scaled"]')).toHaveCount(1);
  await expect(page.locator('.card')).toContainText('Skipped');
  await expect(page.locator('.card')).toContainText('My primary backend stack.');
  await expect(skip).toBeHidden();
  await page.waitForTimeout(500);
  await page.keyboard.press('ArrowRight', { delay: 60 });
  await expect.poll(async () => (await snapshot(page)).stop).toBe(1);
});

test('a screen reader hears what to do on arrival and the text once, when it is whole', async ({ page }) => {
  await play(page);
  // Many of them say nothing of a place that is born with its text.
  await expect(page.locator('p[aria-live]')).toHaveText('');
  await page.evaluate(() => {
    const heard: string[] = [];
    Object.assign(window, { heard });
    new MutationObserver(() => {
      const text = document.querySelector('p[aria-live]')?.textContent?.trim();
      if (text && heard.at(-1) !== text) heard.push(text);
    }).observe(document.querySelector('.play-ui') as Element, { childList: true, subtree: true, characterData: true });
  });
  await arrive(page);
  await train(page);
  await page.waitForTimeout(200);
  const heard = await page.evaluate(() => (window as unknown as { heard: string[] }).heard);
  expect(heard).toHaveLength(2);
  expect(heard[0]).toMatch(/^Python engine\. Double-unders: Two quick presses/);
  expect(heard[1]).toBe('My primary backend stack.');
  await expect(page.locator('p[aria-live]')).toHaveCount(1);
});

test.describe('a card that does not fit', () => {
  test.use({ viewport: { width: 1280, height: 540 } });

  test('is read with the arrows once its text has the focus, and the right one still goes on', async ({ page }) => {
    await saveAllBut(page, (_, index, count) => index >= count - 2);
    await play(page, '/play/etreew');
    await arrive(page);
    await train(page);
    const text = page.locator('.card-body');
    await text.focus();
    expect(await text.evaluate((item) => item.scrollHeight - item.clientHeight)).toBeGreaterThan(20);
    await page.keyboard.press('ArrowDown');
    await expect.poll(() => text.evaluate((item) => item.scrollTop)).toBeGreaterThan(0);
    await page.waitForTimeout(600);
    await page.keyboard.press('ArrowRight', { delay: 60 });
    await expect(text).toBeHidden();
  });
});
