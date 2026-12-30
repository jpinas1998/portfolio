import { expect, test } from '@playwright/test';
import { arrive, play, problems, train } from './support';

for (const path of ['/', '/es', '/cv', '/es/cv', '/nope']) {
  test(`axe finds nothing in ${path}`, async ({ page }) => {
    await page.goto(path);
    if (!path.includes('cv') && path !== '/nope') await expect(page.locator('canvas')).toHaveAttribute('data-live', 'true');
    expect(await problems(page)).toEqual([]);
  });
}

test('axe finds nothing in the game, its panels and the terminal', async ({ page }) => {
  await play(page);
  // Once everything has come in: halfway, nothing has its colours yet.
  await page.waitForTimeout(500);
  expect(await problems(page), 'game').toEqual([]);
  await page.keyboard.press('KeyP');
  for (const tab of ['Map', 'Settings', 'Achievements', 'Controls']) {
    await page.getByRole('tab', { name: tab }).click();
    expect(await problems(page), tab).toEqual([]);
  }
  await page.keyboard.press('Escape');
  await page.keyboard.press('Backquote');
  await page.getByRole('textbox').fill('help');
  await page.keyboard.press('Enter');
  expect(await problems(page), 'terminal').toEqual([]);
  await page.keyboard.press('Escape');
  await arrive(page);
  await page.waitForTimeout(500);
  expect(await problems(page), 'stop').toEqual([]);
  await train(page);
  await page.waitForTimeout(500);
  expect(await problems(page), 'card').toEqual([]);
  await page.keyboard.press('KeyP');
  await page.getByRole('button', { name: /Voltia/i }).first().click();
  expect(await problems(page), 'station').toEqual([]);
});
