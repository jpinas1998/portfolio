import { expect, test } from '@playwright/test';
import { readPhone } from '../src/content/profile';
import { SIZES } from './support';

const digits = (text: string) => text.replace(/\D/g, '');
const PHONE = digits(readPhone()).slice(2);

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  for (const [path, words] of [
    ['/cv', ['Etreew', 'KODS', 'ITMX', 'CUJAE', 'Hermanos Ameijeiras', 'Union of Computer Scientists of Cuba', 'Nov 2021 – Nov 2023', 'ClickHouse', 'Spanish', 'awards']],
    ['/es/cv', ['Etreew', 'KODS', 'ITMX', 'CUJAE', 'Hermanos Ameijeiras', 'Unión de Informáticos de Cuba', 'Nov 2021 – Nov 2023', 'ClickHouse', 'Español', 'premios']],
  ] as const) {
    test(`${path} has the whole career`, async ({ page }) => {
      await page.goto(path);
      const text = await page.locator('main').innerText();
      for (const word of words) expect(text).toContain(word);
      await expect(page.getByRole('link', { name: 'jpinas1998@gmail.com' })).toBeVisible();
    });
  }
});

test('the CV fits in four A4 pages and splits no project', async ({ page }) => {
  await page.goto('/cv');
  await page.evaluate(() => document.fonts.ready);
  const pdf = (await page.pdf({ preferCSSPageSize: true })).toString('latin1');
  expect(pdf.match(/\/Type\s*\/Page\b(?!s)/g)?.length).toBeLessThanOrEqual(4);
  await page.emulateMedia({ media: 'print' });
  const rules = await page.locator('.cv-station').evaluateAll((list) => list.map((item) => getComputedStyle(item).breakInside));
  expect(new Set(rules)).toEqual(new Set(['avoid']));
  await expect(page.locator('.cv-bar')).toBeHidden();
});

test('a shared link has a title, a description, an image and valid data', async ({ page, request }) => {
  for (const path of ['/', '/cv', '/es/cv', '/play/etreew']) {
    await page.goto(path);
    const content = (name: string) => page.locator(`meta[property="${name}"]`).getAttribute('content');
    expect(await content('og:title')).toContain('Joaquín Pina Socorro');
    expect((await content('og:description'))?.length).toBeGreaterThan(60);
    const image = await request.get(new URL((await content('og:image')) ?? '').pathname);
    const bytes = await image.body();
    expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([1200, 630]);
    const person = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent()) ?? '{}');
    expect(person).toMatchObject({ '@type': 'Person', name: 'Joaquín Pina Socorro' });
    expect(person.telephone).toBeUndefined();
  }
});

test('only the addresses that exist answer', async ({ request }) => {
  for (const path of ['/', '/es', '/cv', '/es/cv', '/play', '/play/etreew', '/es/play/etreew', '/robots.txt', '/sitemap.xml']) {
    expect((await request.get(path)).status(), path).toBe(200);
  }
  for (const path of ['/nope', '/es/nope', '/cv/nope', '/playing', '/play/a/b', '/es/play/a/b']) {
    expect((await request.get(path)).status(), path).toBe(404);
  }
});

test('a wrong address leads home and to the CV', async ({ page }) => {
  await page.goto('/nope');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('No rep');
  await page.getByRole('link', { name: 'Read the CV' }).click();
  await expect(page).toHaveURL('/cv');
});

test.describe('with the browser in Spanish', () => {
  test.use({ locale: 'es-ES' });

  test('the first visit is in Spanish and English is remembered', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL('/es');
    await expect(page.getByRole('link', { name: 'Jugar mi carrera' })).toBeVisible();
    await page.getByRole('link', { name: 'English' }).click();
    await expect(page).toHaveURL('/');
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Play my career' })).toBeVisible();
    await expect(page).toHaveURL('/');
  });
});

test('the phone number appears only when asked for', async ({ page, request }) => {
  for (const path of ['/', '/cv', '/es', '/es/cv', '/nope']) {
    expect(digits(await (await request.get(path)).text()), path).not.toContain(PHONE);
  }
  await page.goto('/cv');
  expect(digits(await page.content())).not.toContain(PHONE);
  await page.getByRole('button', { name: 'Show phone number' }).click();
  expect(digits(await page.locator('address').innerText())).toContain(PHONE);
});

for (const { width, height, touch } of SIZES) {
  test(`the home page says who he is at ${width}×${height} without scrolling`, async ({ browser }) => {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch, isMobile: touch });
    await page.goto('/');
    for (const item of [
      page.getByRole('heading', { name: /Joaquín Pina Socorro/ }),
      page.getByText(/^Development team lead and backend engineer/),
      page.getByText(/A Coruña, Spain\. Now at Etreew\./),
      page.getByRole('link', { name: 'Play my career' }),
      page.getByRole('link', { name: /^Play in 30/ }),
      page.getByRole('link', { name: 'Read the CV' }),
      page.getByRole('link', { name: 'Email' }),
    ]) {
      await expect(item).toBeInViewport({ ratio: 1 });
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.close();
  });
}

test('the live scene replaces the still one', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.home-scene canvas')).toHaveAttribute('data-live', 'true');
});

test('nothing fails in the console along the way', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  // The analytics script only exists once deployed on Vercel.
  page.on('console', (message) => {
    if (message.type() === 'error' && !message.location().url.includes('/_vercel/')) errors.push(message.text());
  });
  for (const path of ['/', '/es', '/cv', '/es/cv', '/play/etreew']) {
    await page.goto(path);
    await page.waitForTimeout(500);
  }
  expect(errors).toEqual([]);
});
