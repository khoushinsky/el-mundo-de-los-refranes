import { defineConfig } from '@playwright/test';

const root = 'http://127.0.0.1:4181/field-guide/';

export default defineConfig({
  testDir: './tests',
  outputDir: 'test-results/browser',
  testMatch: '**/*.e2e.ts',
  timeout: 30_000,
  workers: 2,
  use: {
    baseURL: root,
    channel: process.env.PLAYWRIGHT_CHROME_CHANNEL || undefined,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4181 --strictPort --base /field-guide/',
    url: root,
    reuseExistingServer: !process.env.CI,
  },
});
