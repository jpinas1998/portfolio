import { expect, test } from '@playwright/test';
import { advance, arrive, play, problems, SIZES, snapshot, tooSmall, tooWide, train, trip } from './support';

test('moves on every frame', async ({ page }) => {
  await play(page);
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(120);
  const moved = await page.evaluate(
    () =>
      new Promise<{ frames: number; changes: number }>((resolve) => {
        const read = () => (window as unknown as { backendWod: { state(): { player: { x: number } } } }).backendWod.state().player.x;
        let last = read();
        let frames = 0;
        let changes = 0;
        const tick = () => {
          const x = read();
          if (x !== last) changes += 1;
          last = x;
          frames += 1;
          if (frames < 24) requestAnimationFrame(tick);
          else resolve({ frames, changes });
        };
        requestAnimationFrame(tick);
      }),
  );
  await page.keyboard.up('ArrowRight');
  expect(moved.changes).toBeGreaterThanOrEqual(22);
});

test('stops and pauses when the window loses focus', async ({ page }) => {
  await play(page);
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(300);
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await expect(page.getByRole('dialog', { name: 'Rest' })).toBeVisible();
  const { player } = await snapshot(page);
  await page.waitForTimeout(400);
  expect((await snapshot(page)).player.x).toBe(player.x);
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await page.getByRole('button', { name: 'Keep playing' }).click();
  await page.waitForTimeout(400);
  expect((await snapshot(page)).player.vx).toBe(0);
});

test('clicking a button gives the keys back to the game, and the terminal keeps them', async ({ page }) => {
  await play(page);
  await page.getByRole('button', { name: 'Mute' }).click();
  await page.keyboard.press('Space', { delay: 60 });
  expect((await snapshot(page)).player.y).toBeLessThan(0);
  await expect(page.getByRole('button', { name: 'Turn sound on' })).toBeVisible();

  await page.keyboard.press('Backquote');
  await page.waitForTimeout(400);
  const before = await snapshot(page);
  await page.getByRole('textbox').pressSequentially('play etreew', { delay: 30 });
  expect((await snapshot(page)).player.x).toBe(before.player.x);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/play\/etreew/);
  expect((await snapshot(page)).chapter).toBe('etreew');
});

test('"back" closes the panel first and then leaves for the home page', async ({ page }) => {
  await play(page, '/play/etreew');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page).toHaveURL(/\/play\/etreew/);
  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('link', { name: 'Play my career' })).toBeVisible();
});

test('the CV opens from the game and the game waits as it was', async ({ page }) => {
  await play(page);
  await arrive(page);
  await train(page, 2);
  await page.waitForTimeout(400);
  const before = await snapshot(page);
  await page.getByRole('button', { name: 'CV', exact: true }).click();
  await expect(page).toHaveURL('/cv');
  await expect(page.getByRole('heading', { name: 'Experience' })).toBeVisible();
  await page.waitForTimeout(1200);
  await page.getByRole('button', { name: 'Back to the game' }).click();
  await expect(page.locator('.hud-clock')).toBeVisible();
  const after = await snapshot(page);
  expect([after.stop, after.phase, after.done]).toEqual([before.stop, 'train', before.done]);
  expect(after.time - before.time).toBeLessThan(1);
});

test('the pause menu reaches every chapter, project and setting', async ({ page }) => {
  await play(page);
  await page.keyboard.press('KeyP');
  const menu = page.getByRole('dialog', { name: 'Rest' });
  await expect(menu.getByText('0/3 projects finished').first()).toBeVisible();
  await menu.getByRole('button', { name: /Voltia/i }).first().click();
  await expect(page.getByRole('dialog', { name: /Voltia/i })).toContainText('Vue.js');
  await page.keyboard.press('Escape');
  await expect(menu).toBeVisible();

  await menu.getByRole('tab', { name: 'Achievements' }).click();
  await expect(menu.getByText('Squash 20 bugs')).toBeVisible();
  await menu.getByRole('tab', { name: 'Settings' }).click();
  await menu.getByLabel('Music').fill('20');
  await expect(menu.getByRole('radio', { name: /Professor/ })).toBeDisabled();
  await menu.getByRole('link', { name: 'Español' }).click();
  await expect(page).toHaveURL(/\/es\/play\/warm-up/);
  await expect(page.getByRole('tab', { name: 'Ajustes' })).toBeVisible();
  await page.getByRole('tab', { name: 'Mapa' }).click();
  await page.getByRole('button', { name: 'Ir a este capítulo' }).last().click();
  await expect(page).toHaveURL(/\/es\/play\/etreew/);
  const sound = await page.evaluate(() => JSON.parse(localStorage.getItem('backend-wod-save') ?? '{}').sound);
  expect(sound.music).toBe(0.2);
});

test('the keyboard alone finishes the circuit in less than 6 s for each stop, and the end sums it up', async ({ page }) => {
  test.setTimeout(200_000);
  await play(page);
  let state = await snapshot(page);
  const count = state.stops.length;
  while (state.phase !== 'over') state = await advance(page);
  expect(state.results).toEqual(Array(count).fill('done'));
  expect(state.seconds).toBeLessThan(count * 6);

  // First the last project, and then how it went.
  await expect(page.locator('.card')).toContainText('Voltia');
  const dialog = page.getByRole('dialog', { name: 'Workout complete' });
  await page.waitForTimeout(500);
  await expect(dialog).toBeHidden();
  await page.keyboard.press('ArrowRight', { delay: 60 });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('Games');
  await expect(dialog).toContainText(`${state.kg} kg`);
  await expect(dialog.getByText(`${count}/${count}`)).toBeVisible();
  await expect(dialog.getByRole('link', { name: 'Write to Joaquín' })).toHaveAttribute('href', 'mailto:jpinas1998@gmail.com');
  for (const name of ['Read the CV', 'Share', 'Play again', 'Close']) {
    await expect(dialog.getByRole('button', { name, exact: true })).toBeVisible();
  }
  expect(await problems(page)).toEqual([]);
  for (const { width, height } of SIZES) {
    await page.setViewportSize({ width, height });
    expect([...(await tooWide(page)), ...(await tooSmall(page, false))], `${width}×${height}`).toEqual([]);
    await expect(dialog.getByRole('button', { name: 'Close' })).toBeInViewport({ ratio: 1 });
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect(page.getByRole('button', { name: 'See the result' })).toBeVisible();
  const { time } = await snapshot(page);
  await page.waitForTimeout(500);
  expect((await snapshot(page)).time).toBe(time);
});

test('with reduced motion nothing moves but the player', async ({ browser }) => {
  const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 1000, height: 700 } });
  await play(page);
  await page.waitForTimeout(1100);
  const clip = { x: 0, y: 200, width: 1000, height: 120 };
  const first = await page.screenshot({ clip });
  await page.waitForTimeout(1000);
  expect(first.equals(await page.screenshot({ clip }))).toBe(true);
  await train(page);
  // The next stop is there at once, without the run.
  const [{ seconds }] = await Promise.all([trip(page), advance(page)]);
  expect(seconds).toBeLessThan(0.1);
  const { particles, camera, coming, stop } = await snapshot(page);
  expect([particles, camera.shakeX, coming, stop]).toEqual([0, 0, null, 1]);
  await page.close();
});

test('on a phone the lit buttons are the ones that count, and they work', async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await play(page);
  const lit = () => page.locator('.pad-button[data-lit="true"]').evaluateAll((list) => list.map((item) => item.getAttribute('aria-label')));
  const touch = await page.context().newCDPSession(page);
  const press = async (name: string, time: number) => {
    const box = await page.getByRole('button', { name, exact: true }).boundingBox();
    if (!box) throw new Error(`no ${name}`);
    const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
    await page.waitForTimeout(time);
    const during = await snapshot(page);
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    return during;
  };
  expect(await lit()).toEqual(['Right', 'Jump']);
  expect((await press('Right', 250)).player.vx).toBeGreaterThan(50);
  expect((await press('Left', 200)).player.vx).toBeLessThan(0);
  expect((await press('Right', 1400)).phase).toBe('train');
  expect(await lit()).toEqual(['Action']);
  await page.waitForTimeout(350);
  await press('Action', 60);
  expect((await snapshot(page)).waiting).toBe(false);
  await expect.poll(async () => {
    const { cue } = await snapshot(page);
    if (cue?.kind === 'track' && cue.position > cue.from && cue.position < cue.to - 0.1) await press('Action', 20);
    return (await snapshot(page)).done;
  }, { intervals: [10] }).toBeGreaterThan(0);
  await page.close();
});

test('a broken save or no storage at all does not stop the game', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('backend-wod-save', '{"version":3,"stops":'));
  await play(page);
  expect((await snapshot(page)).chapter).toBe('warm-up');
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('denied');
      },
    });
  });
  await play(page, '/play/etreew');
  expect((await snapshot(page)).chapter).toBe('etreew');
});

test('if the game cannot be downloaded there is still a way to the CV', async ({ page }) => {
  await page.route('**/assets/Play-*.js', (route) => route.abort());
  await page.goto('/play');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('No rep: the game failed');
  await page.getByRole('link', { name: 'Read the CV' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Joaquín Pina');
});
