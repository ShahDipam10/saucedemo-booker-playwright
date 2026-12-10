import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '../../src/fixtures/ui.fixtures';
import { CATALOGUE, PRODUCTS } from '../../src/data/products';
import { PASSWORD, USERS, authFile } from '../../src/data/users';

/**
 * Regenerates the screenshots and timing data referenced by docs/bugs/*.md.
 * Skipped in normal runs so evidence files are not rewritten on every execution:
 *    npm run evidence
 */
const EVIDENCE_DIR = path.join(__dirname, '..', '..', 'docs', 'evidence');

test.describe('Capture evidence', { tag: '@evidence' }, () => {
  test.skip(!process.env.CAPTURE_EVIDENCE, 'set CAPTURE_EVIDENCE=1 (use: npm run evidence)');

  test.beforeAll(() => fs.mkdirSync(EVIDENCE_DIR, { recursive: true }));

  test.describe('problem_user', () => {
    test.use({ storageState: authFile(USERS.problem) });

    test('BUG-001 checkout form', async ({ inventoryPage, cartPage, checkoutInfoPage, page }) => {
      await inventoryPage.goto();
      await inventoryPage.addToCart(PRODUCTS.backpack);
      await inventoryPage.header.openCart();
      await cartPage.checkout();
      // eslint-disable-next-line playwright/prefer-locator -- page-object method, not Page.fill
      await checkoutInfoPage.fill({ firstName: 'Alice', lastName: 'Smith', postalCode: '90210' });
      await expect(checkoutInfoPage.postalCodeInput).toHaveValue('90210');
      await page.screenshot({ path: path.join(EVIDENCE_DIR, 'bug-001-form-after-typing.png') });

      await checkoutInfoPage.continue();
      await expect(checkoutInfoPage.errorMessage).toBeVisible();
      await page.screenshot({ path: path.join(EVIDENCE_DIR, 'bug-001-last-name-error.png') });
    });

    test('OBS-1 images, OBS-2 sorting, OBS-3 add to cart', async ({ inventoryPage, page }) => {
      await inventoryPage.goto();
      await expect(inventoryPage.items).toHaveCount(CATALOGUE.length);
      await page.screenshot({
        path: path.join(EVIDENCE_DIR, 'obs-1-identical-images.png'),
        fullPage: true,
      });

      await inventoryPage.sortBy('lohi');
      // Observed for problem_user: the dropdown snaps back to A-Z and the list is unchanged.
      await expect(inventoryPage.sortDropdown).toHaveValue('az');
      await page.screenshot({ path: path.join(EVIDENCE_DIR, 'obs-2-sort-lohi-no-effect.png') });

      for (const product of CATALOGUE) {
        await inventoryPage.addToCart(product);
      }
      await expect(inventoryPage.header.cartBadge).toBeVisible();
      await page.screenshot({
        path: path.join(EVIDENCE_DIR, 'obs-3-add-to-cart-partial.png'),
        fullPage: true,
      });
    });
  });

  test.describe('performance_glitch_user', () => {
    test.use({ storageState: { cookies: [], origins: [] } });

    test('BUG-002 latency measurements', async ({ loginPage, inventoryPage, page }) => {
      const RUNS = 5;
      const results: Array<{ user: string; run: number; loginMs: number; sortMs: number }> = [];

      for (const user of [USERS.standard, USERS.performanceGlitch]) {
        for (let run = 1; run <= RUNS; run++) {
          await page.context().clearCookies();
          await loginPage.goto();
          await loginPage.usernameInput.fill(user);
          await loginPage.passwordInput.fill(PASSWORD);

          const loginStart = Date.now();
          await loginPage.loginButton.click();
          await expect(inventoryPage.items.first()).toBeVisible({ timeout: 20_000 });
          const loginMs = Date.now() - loginStart;

          const sortStart = Date.now();
          await inventoryPage.sortBy('lohi');
          await expect(inventoryPage.itemNames.first()).toHaveText(PRODUCTS.onesie.name, {
            timeout: 20_000,
          });
          const sortMs = Date.now() - sortStart;

          results.push({ user, run, loginMs, sortMs });
        }
      }

      fs.writeFileSync(
        path.join(EVIDENCE_DIR, 'bug-002-latency.json'),
        JSON.stringify({ capturedAt: new Date().toISOString(), runs: results }, null, 2) + '\n',
      );
    });
  });
});
