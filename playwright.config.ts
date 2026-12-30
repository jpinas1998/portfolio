import { defineConfig, devices } from '@playwright/test';

const port = 4391;

/** The browser tests run against the same preview as `npm run preview`: built, and with the rules of `vercel.json`. */
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: [['list']],
  timeout: 45_000,
  use: { ...devices['Desktop Chrome'], baseURL: `http://localhost:${port}`, viewport: { width: 1440, height: 900 }, locale: 'en-US' },
  webServer: { command: `npm run build && PORT=${port} node scripts/preview.mjs`, port, timeout: 180_000 },
});
