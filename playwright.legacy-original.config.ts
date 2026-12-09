import { defineConfig, devices } from '@playwright/test';

/**
 * Runs ONLY the original, unmodified legacy tests so their unreliability can be
 * demonstrated on demand:  npm run test:legacy:original
 * (fullyParallel mirrors the way the assignment's repeat command exercises them.)
 */
export default defineConfig({
  testDir: './tests/legacy',
  testMatch: /legacy-original\.ts/,
  fullyParallel: true,
  retries: 0,
  timeout: 30_000,
  reporter: [['list']],
  use: { ...devices['Desktop Chrome'], screenshot: 'off', video: 'off', trace: 'off' },
});
