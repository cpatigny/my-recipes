import { defineConfig } from '@playwright/test';

const port = 15372;
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: './rehearsal',
  testMatch: '**/*.spec.mts',
  workers: 1,
  timeout: 60000,
  expect: { timeout: 10000 },
  reporter: 'line',
  use: {
    baseURL,
    browserName: 'chromium',
    trace: 'retain-on-failure',
  },
  webServer: {
    env: { MYRECIPES_PLAYWRIGHT: '1' },
    command: `npm run essai -- --port ${port}${process.env.MYRECIPES_INTEGRATION === '1' ? ' --docker' : ''}`,
    url: `${baseURL}/connexion`,
    reuseExistingServer: false,
    timeout: 120000,
  },
});
