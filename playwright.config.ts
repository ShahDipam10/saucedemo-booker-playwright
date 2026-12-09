import { defineConfig, devices } from '@playwright/test';
import { env } from './src/config/env';
import { USERS, authFile } from './src/data/users';

const isCI = !!process.env.CI;

export default defineConfig({
  testDir: './tests',
  // Both targets are shared public demo systems: keep parallelism modest and polite.
  fullyParallel: true,
  workers: isCI ? 2 : 4,
  forbidOnly: isCI,
  // One CI retry so a transient network blip does not fail the build; flakes stay visible
  // in the report ("flaky" status) instead of being hidden. Locally: no retries, fail fast.
  retries: isCI ? 1 : 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: isCI
    ? [['github'], ['list'], ['html', { open: 'never' }]]
    : [['list'], ['html', { open: 'never' }]],

  use: {
    baseURL: env.sauceBaseUrl,
    // Sauce Demo uses data-test attributes; this makes page.getByTestId('login-button') work.
    testIdAttribute: 'data-test',
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  projects: [
    // Logs in once per user and stores the browser state in .auth/<user>.json
    {
      name: 'ui-setup',
      testDir: './tests/setup',
      testMatch: /auth\.setup\.ts/,
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'ui-chromium',
      testDir: './tests/ui',
      dependencies: ['ui-setup'],
      use: { ...devices['Desktop Chrome'], storageState: authFile(USERS.standard) },
    },
    {
      name: 'exploratory',
      testDir: './tests/exploratory',
      dependencies: ['ui-setup'],
      use: { ...devices['Desktop Chrome'] },
    },
    // Corrected versions of the four unreliable tests. Self-contained: no storage state.
    {
      name: 'legacy',
      testDir: './tests/legacy',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'api',
      testDir: './tests/api',
      use: {
        baseURL: env.bookerBaseUrl,
        extraHTTPHeaders: { Accept: 'application/json' },
      },
    },
  ],
});
