// npm run images: draws the still home scene and the picture for shared links with the code of the game.
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const PICTURES = [
  { file: 'public/scene.png', width: 640, height: 360, query: 'focus=0.72' },
  { file: 'public/og.png', width: 1200, height: 630, query: 'focus=0.76&card' },
];

const server = await createServer({ server: { port: 0 }, logLevel: 'warn' });
await server.listen();
const browser = await chromium.launch();
try {
  const { port } = server.httpServer.address();
  await Promise.all(
    PICTURES.map(async ({ file, width, height, query }) => {
      const page = await browser.newPage({ viewport: { width, height } });
      await page.goto(`http://localhost:${port}/scripts/images.html?${query}`);
      await page.waitForSelector('[data-ready]', { state: 'attached', timeout: 10_000 });
      await page.screenshot({ path: file });
      console.log(file);
    }),
  );
} finally {
  await browser.close();
  await server.close();
}
