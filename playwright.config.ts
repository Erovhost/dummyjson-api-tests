import { defineConfig } from '@playwright/test';

import { env } from './src/config/env';

/**
 * API-only Playwright configuration.
 * No browser binaries are required: every test goes through `APIRequestContext`.
 */
export default defineConfig({
  testDir: './tests',
  outputDir: 'test-results',

  // Тесты независимы друг от друга, поэтому запускаем их параллельно.
  fullyParallel: true,
  forbidOnly: env.isCI,
  retries: env.isCI ? 2 : 1,
  workers: env.isCI ? 2 : undefined,

  timeout: 60_000,
  expect: { timeout: 10_000 },

  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['junit', { outputFile: 'test-results/junit.xml' }],
  ],

  use: {
    baseURL: env.baseUrl,
    extraHTTPHeaders: { Accept: 'application/json' },
  },

  projects: [{ name: 'api' }],
});
