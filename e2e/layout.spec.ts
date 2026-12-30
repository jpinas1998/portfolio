import { expect, test, type Page } from '@playwright/test';
import { arrive, overlap, play, saveAllBut, saveProgress, SIZES, snapshot, tooSmall, tooWide, train, type Box } from './support';

const boxes = (page: Page, selector: string): Promise<(Box & { name: string })[]> =>
  page.locator(selector).evaluateAll((list) =>
    list
      .filter((item) => item.checkVisibility({ visibilityProperty: true, opacityProperty: true }))
      .map((item) => {
        const { x, y, width, height } = item.getBoundingClientRect();
        return { x, y, width, height, name: `${item.className} ${item.textContent?.trim().slice(0, 20)}` };
      }),
  );

for (const { width, height, touch } of SIZES) {
  test.describe(`${width}×${height}`, () => {
    // The phones of these sizes have two or three real pixels for each one of the page.
    test.use({ viewport: { width, height }, hasTouch: touch, isMobile: touch, deviceScaleFactor: touch ? 2 : 1 });

    /** Everything on the scoreboard, against each other and against what cannot be missed in the scene. */
    const clashes = async (page: Page, where: string): Promise<string[]> => {
      const items = await boxes(page, '.hud > *:not(.hud-buttons), .hud-button:not(.card *), .order, .sign, .card, .skip, .pad-button, .toasts');
      const { player, gauge, phase } = await snapshot(page);
      // Upright, the card grows over the scene as much as it needs.
      const hero = height > width && (phase === 'read' || phase === 'over') ? [] : [{ name: 'the character', ...player.screen }];
      const scene = [...hero, ...(gauge ? [{ name: 'the gauge', ...gauge }] : [])];
      const found = items.flatMap((item, index) => [
        // An achievement goes over the name of the chapter for a moment, on purpose.
        ...[...items.slice(index + 1), ...scene].filter((other) => overlap(item, other) && !/toasts/.test(item.name + other.name)).map((other) => `${item.name} | ${other.name}`),
        ...(item.x < -0.5 || item.y < -0.5 || item.x + item.width > width + 0.5 || item.y + item.height > height + 0.5 ? [`${item.name} is cut`] : []),
        ...scene.filter((other) => /toasts/.test(item.name) && overlap(item, other)).map((other) => `${item.name} | ${other.name}`),
      ]);
      const text = await page.locator('.sign, .card-buttons, .card-done').evaluateAll((list) => list.filter((item) => item.scrollWidth > item.clientWidth + 1).map((item) => `${item.className} is too wide`));
      found.push(...text);
      expect(items.length, where).toBeGreaterThan(5);
      return found.map((clash) => `${where}: ${clash}`);
    };

    for (const [lang, skip, result, close] of [['', 'Skip', 'See the result', 'Close'], ['/es', 'Omitir', 'Ver el resultado', 'Cerrar']] as const) {
      test(`nothing covers anything in the stop with the longest text, in ${lang || 'English'}`, async ({ page }) => {
        const stops = await saveAllBut(page, (key) => key === 'etreew/voltia');
        await play(page, `${lang}/play/etreew`);
        // Once everything has come in.
        await page.waitForTimeout(500);
        const found = await clashes(page, 'running');
        await arrive(page);
        await page.waitForTimeout(400);
        found.push(...(await clashes(page, 'training')));
        await expect(page.getByRole('button', { name: skip, exact: true })).toBeVisible({ timeout: 12_000 });
        found.push(...(await clashes(page, 'with the button to skip')));
        await page.getByRole('button', { name: skip, exact: true }).click();
        await page.waitForTimeout(500);
        found.push(...(await clashes(page, 'with the whole project')));
        await page.getByRole('button', { name: result }).click();
        await expect(page.getByRole('dialog')).toBeVisible();
        await page.getByRole('dialog').getByRole('button', { name: close, exact: true }).click();
        await page.waitForTimeout(500);
        found.push(...(await clashes(page, 'at the end')));
        expect(found).toEqual([]);
        expect(stops.length).toBeGreaterThan(5);
      });
    }

    for (const lang of ['', '/es']) {
      test(`the boss is seen in its four rounds, and nothing covers what counts, in ${lang || 'English'} (0007, CA-11)`, async ({ page }) => {
        const stops = await saveAllBut(page, (_, index, count) => index === count - 1, { read: true });
        await play(page, `${lang}/play`);
        await arrive(page);
        const found: string[] = [];
        for (let round = 0; round < 4; round += 1) {
          await page.waitForFunction((at) => (window as unknown as { backendWod: { state(): { round: number } } }).backendWod.state().round === at, round);
          await page.waitForTimeout(900);
          found.push(...(await clashes(page, `round ${round + 1}`)));
          const { boss, done, total } = await snapshot(page);
          const { screen } = boss!;
          const seen = await page.evaluate(({ x, y, width: w, height: h }) => {
            const scene = document.querySelector('.play-scene')!;
            const spots = Array.from({ length: 200 }, (_, index) => [x + ((index % 10) + 0.5) * (w / 10), y + (Math.floor(index / 10) + 0.5) * (h / 20)]);
            // What lets the clicks through is on top all the same.
            const panels = [...document.querySelectorAll('.sign, .order, .hud > *, .pad-button')].filter((item) => item.checkVisibility()).map((item) => item.getBoundingClientRect());
            const { left, right, top, bottom } = scene.getBoundingClientRect();
            return spots.filter(([a, b]) => a > left && a < right && b > top && b < bottom && !panels.some((box) => a > box.left && a < box.right && b > box.top && b < box.bottom)).length / 200;
          }, screen);
          expect(seen, `round ${round + 1}`).toBeGreaterThanOrEqual(0.5);
          const { reps } = { reps: [1, 3, 5, total][round] };
          expect(done).toBeLessThan(reps);
          await train(page, reps);
        }
        // The last one of all earns several achievements at once, and they fit too.
        await expect(page.locator('.toasts li').nth(3)).toBeAttached();
        await page.waitForTimeout(900);
        found.push(...(await clashes(page, 'the achievements')));
        expect(found).toEqual([]);
        expect(stops.at(-1)?.exercise).toBe('boss');
      });
    }

    for (const half of [0, 1]) {
      test(`nothing covers the character or the gauge in any stop, whatever it does (half ${half + 1})`, async ({ page }) => {
        test.setTimeout(90_000);
        await play(page);
        const { stops } = await snapshot(page);
        const middle = Math.ceil(stops.length / 2);
        const found: string[] = [];
        for (let at = half * middle; at < (half ? stops.length : middle); at += 1) {
          // From a page without the game, that would save its own when leaving.
          await page.goto('/nope');
          await page.evaluate(
            (keys) => {
              const run = { result: 'done', time: 4, reps: 20, noReps: 1 };
              localStorage.setItem('backend-wod-save', JSON.stringify({ version: 3, stops: Object.fromEntries(keys.map((key) => [key, run])) }));
            },
            stops.slice(0, at).map(({ key }) => key),
          );
          await play(page, '/play');
          expect((await arrive(page)).stop).toBe(at);
          await page.waitForTimeout(400);
          found.push(...(await clashes(page, `${stops[at].key}, shown`)));
          await page.keyboard.press('ArrowDown', { delay: 30 });
          await page.waitForTimeout(100);
          expect((await snapshot(page)).waiting).toBe(false);
          found.push(...(await clashes(page, `${stops[at].key}, being done`)));
        }
        expect(found).toEqual([]);
      });
    }

    test('the project is the biggest thing there is to read', async ({ page }) => {
      await play(page);
      await arrive(page);
      const size = (selector: string) => page.locator(selector).first().evaluate((item) => parseFloat(getComputedStyle(item).fontSize));
      const [title, text, order, chapter] = [await size('.sign h2'), await size('.sign-text'), await size('.order'), await size('.hud-chapter strong')];
      expect(title).toBeGreaterThan(Math.max(order, chapter));
      expect(text).toBeGreaterThanOrEqual(Math.max(17, touch ? 0 : order * 0.95));
    });

    test('texts and buttons are big enough in every screen', async ({ page }) => {
      await saveProgress(page, { achievements: ['reader'] });
      for (const path of ['/', '/cv', '/nope']) {
        await page.goto(path);
        expect(await tooSmall(page, touch), path).toEqual([]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(width);
      }
      await play(page);
      expect(await tooSmall(page, touch), 'game').toEqual([]);
      await page.keyboard.press('KeyP');
      for (const tab of ['Map', 'Settings', 'Achievements', 'Controls']) {
        await page.getByRole('tab', { name: tab }).click();
        expect(await tooSmall(page, touch), tab).toEqual([]);
        expect(await tooWide(page), tab).toEqual([]);
      }
      await page.getByRole('tab', { name: 'Map' }).click();
      await page.getByRole('button', { name: /Voltia/i }).first().click();
      expect(await tooSmall(page, touch), 'station').toEqual([]);
    });

    test('the terminal fits with everything it says', async ({ page }) => {
      await page.goto('/');
      await page.getByRole('button', { name: 'Terminal' }).click();
      const line = page.getByRole('dialog').getByRole('textbox');
      for (const order of ['help', 'whoami', 'ls', 'cat voltia', 'contact']) {
        await line.fill(order);
        await line.press('Enter');
        expect(await tooWide(page), order).toEqual([]);
      }
      expect(await tooSmall(page, touch)).toEqual([]);
      await expect(line).toBeInViewport({ ratio: 1 });
      await expect(page.getByRole('dialog').getByRole('button', { name: 'Close' })).toBeInViewport({ ratio: 1 });
    });
  });
}
