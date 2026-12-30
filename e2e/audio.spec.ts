import { expect, test } from '@playwright/test';
import { advance, arrive, play, snapshot } from './support';

test.use({ launchOptions: { args: ['--autoplay-policy=user-gesture-required'] } });

test('there is no sound until somebody asks for it', async ({ page }) => {
  await page.addInitScript(() => {
    const Original = window.AudioContext;
    const counter = { created: 0 };
    Object.assign(window, { audioContexts: counter });
    window.AudioContext = class extends Original {
      constructor(options?: AudioContextOptions) {
        super(options);
        counter.created += 1;
      }
    };
  });
  const created = () => page.evaluate(() => (window as unknown as { audioContexts: { created: number } }).audioContexts.created);
  await page.goto('/');
  await page.waitForTimeout(600);
  expect(await created()).toBe(0);
  await play(page);
  await page.waitForTimeout(600);
  expect(await created()).toBe(0);
  await page.keyboard.press('ArrowRight');
  await expect.poll(created).toBe(1);
});

test('muted is silence, also after reloading, and the mix never clips', async ({ page }) => {
  await play(page);
  await page.keyboard.press('ArrowRight');
  await expect.poll(async () => (await snapshot(page)).audio.peak).toBeGreaterThan(0.01);
  await advance(page);
  expect((await snapshot(page)).audio.peak).toBeLessThan(1);

  await page.keyboard.press('KeyM');
  await page.waitForTimeout(900);
  await page.keyboard.press('Space', { delay: 100 });
  await page.waitForTimeout(300);
  expect((await snapshot(page)).audio).toMatchObject({ muted: true, peak: 0 });
  await page.reload();
  await page.waitForFunction(() => 'backendWod' in window);
  await page.keyboard.press('Space', { delay: 100 });
  await page.waitForTimeout(500);
  expect((await snapshot(page)).audio).toMatchObject({ muted: true, peak: 0 });
});

test('the pause menu and a hidden tab stop the music, and the terminal only lowers it', async ({ page }) => {
  await play(page);
  await page.keyboard.press('ArrowRight');
  const scheduled = async () => (await snapshot(page)).audio.scheduled;
  await expect.poll(scheduled).toBeGreaterThan(0);

  await page.keyboard.press('Escape');
  await page.waitForTimeout(150);
  const paused = await scheduled();
  await page.waitForTimeout(900);
  expect(await scheduled()).toBe(paused);
  await page.keyboard.press('Escape');
  await expect.poll(scheduled).toBeGreaterThan(paused);

  await page.keyboard.press('Backquote');
  await expect(page.getByRole('dialog')).toBeVisible();
  const open = await scheduled();
  await expect.poll(scheduled).toBeGreaterThan(open);

  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.waitForTimeout(150);
  const hidden = await scheduled();
  await page.waitForTimeout(900);
  expect(await scheduled()).toBe(hidden);
});

test('without WebAudio the game works and the button says so', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => {
    Object.assign(window, { AudioContext: undefined, webkitAudioContext: undefined });
  });
  await play(page);
  await arrive(page);
  await expect(page.getByRole('button', { name: 'This browser cannot play sound' })).toBeDisabled();
  expect(errors).toEqual([]);
});

test('every chapter has a song of its own', async ({ page }) => {
  await play(page);
  await page.keyboard.press('ArrowRight');
  const song = async () => (await snapshot(page)).audio.song;
  await expect.poll(song).not.toBeNull();
  const before = await song();
  await page.keyboard.press('Backquote');
  await page.getByRole('textbox').fill('play etreew');
  await page.keyboard.press('Enter');
  await expect.poll(song).not.toBe(before);
});
