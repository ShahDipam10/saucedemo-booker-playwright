import { test, expect } from '../../src/fixtures/ui.fixtures';
import { CATALOGUE, PRODUCTS, expectedOrder } from '../../src/data/products';
import { PASSWORD, USERS, authFile } from '../../src/data/users';
import { formatCents } from '../../src/utils/money';

/**
 * Automated checks for CONFIRMED defects (reports: docs/bugs/).
 *
 * Each test asserts the CORRECT behaviour and is marked test.fail(): it PASSES while the
 * defect exists, and starts FAILING ("expected to fail but passed") the day the defect is
 * fixed - a prompt to remove the marker and keep it as a normal regression test.
 *
 * Known trade-off of test.fail(): it also passes on an unrelated failure (e.g. a network
 * error). To limit that risk the steps before the final assertion are minimal, and the same
 * flows are covered by green standard_user tests in tests/ui, which would fail first.
 */
test.describe('Known defects', { tag: '@defect' }, () => {
  test.describe('problem_user', () => {
    test.use({ storageState: authFile(USERS.problem) });

    test('BUG-001: checkout "Last Name" input must not overwrite "First Name"', async ({
      inventoryPage,
      cartPage,
      checkoutInfoPage,
    }) => {
      test.fail(true, 'BUG-001 open: typing in Last Name writes into First Name');
      await inventoryPage.goto();
      await inventoryPage.addToCart(PRODUCTS.backpack);
      await inventoryPage.header.openCart();
      await cartPage.checkout();

      // eslint-disable-next-line playwright/prefer-locator -- page-object method, not Page.fill
      await checkoutInfoPage.fill({ firstName: 'Alice', lastName: 'Smith', postalCode: '90210' });

      await expect(checkoutInfoPage.firstNameInput).toHaveValue('Alice');
      await expect(checkoutInfoPage.lastNameInput).toHaveValue('Smith');
    });

    test('BUG-001b: a problem_user must be able to complete checkout', async ({
      inventoryPage,
      cartPage,
      checkoutInfoPage,
      page,
    }) => {
      test.fail(true, 'BUG-001 open: checkout is blocked by "Last Name is required"');
      await inventoryPage.goto();
      await inventoryPage.addToCart(PRODUCTS.backpack);
      await inventoryPage.header.openCart();
      await cartPage.checkout();

      await checkoutInfoPage.submit({ firstName: 'Alice', lastName: 'Smith', postalCode: '90210' });

      await expect(page).toHaveURL(/checkout-step-two\.html$/);
    });

    test('OBS-1: every product shows its own image', async ({ inventoryPage }) => {
      test.fail(true, 'OBS-1 open: all six products use the same placeholder image');
      await inventoryPage.goto();
      await expect(inventoryPage.items).toHaveCount(CATALOGUE.length);

      const sources = await inventoryPage.itemImages.evaluateAll((imgs) =>
        imgs.map((img) => img.getAttribute('src')),
      );

      expect(new Set(sources).size).toBe(CATALOGUE.length);
    });

    test('OBS-2: sorting by price low to high re-orders the list', async ({ inventoryPage }) => {
      test.fail(true, 'OBS-2 open: sorting has no effect for problem_user');
      await inventoryPage.goto();
      await expect(inventoryPage.items).toHaveCount(CATALOGUE.length);

      await inventoryPage.sortBy('lohi');

      await expect(inventoryPage.itemPrices).toHaveText(
        expectedOrder('lohi').map((p) => formatCents(p.priceCents)),
        { timeout: 3_000 },
      );
    });

    test('OBS-3: every "Add to cart" button adds its product', async ({ inventoryPage }) => {
      test.fail(true, 'OBS-3 open: 3 of 6 add-to-cart buttons do nothing');
      await inventoryPage.goto();

      for (const product of CATALOGUE) {
        await inventoryPage.addToCart(product);
      }

      await expect(inventoryPage.header.cartBadge).toHaveText(String(CATALOGUE.length), {
        timeout: 3_000,
      });
    });
  });

  test.describe('performance_glitch_user', () => {
    test.use({ storageState: { cookies: [], origins: [] } });

    // NOTE: the page freezes its main thread INSIDE the click/select handler, so Playwright's
    // own action call does not return until the freeze ends. The user-perceived latency is
    // therefore "action start -> result visible", which is what is measured here.
    const LATENCY_BUDGET_MS = 2_000;

    test('BUG-002: login completes within 2 seconds', async ({ loginPage, inventoryPage }) => {
      test.fail(true, 'BUG-002 open: login takes ~5s to complete');
      await loginPage.goto();
      await loginPage.usernameInput.fill(USERS.performanceGlitch);
      await loginPage.passwordInput.fill(PASSWORD);

      const started = Date.now();
      await loginPage.loginButton.click();
      await expect(inventoryPage.items.first()).toBeVisible({ timeout: 20_000 });
      const elapsed = Date.now() - started;

      test.info().annotations.push({ type: 'measured', description: `login took ${elapsed} ms` });
      expect(elapsed, 'login latency (ms)').toBeLessThan(LATENCY_BUDGET_MS);
    });

    test('BUG-002b: sorting completes within 2 seconds', async ({ loginPage, inventoryPage }) => {
      test.fail(true, 'BUG-002 open: sorting freezes the UI for ~5s');
      await loginPage.loginAs(USERS.performanceGlitch);
      await expect(inventoryPage.items).toHaveCount(CATALOGUE.length, { timeout: 20_000 });

      const started = Date.now();
      await inventoryPage.sortBy('lohi');
      await expect(inventoryPage.itemNames.first()).toHaveText(PRODUCTS.onesie.name, {
        timeout: 20_000,
      });
      const elapsed = Date.now() - started;

      test.info().annotations.push({ type: 'measured', description: `sort took ${elapsed} ms` });
      expect(elapsed, 'sort latency (ms)').toBeLessThan(LATENCY_BUDGET_MS);
    });
  });
});
