import { test, expect } from '../../src/fixtures/ui.fixtures';
import { PRODUCTS, expectedOrder } from '../../src/data/products';
import { USERS } from '../../src/data/users';
import { formatCents } from '../../src/utils/money';

/**
 * Corrected versions of the four legacy tests. Diagnosis for each is in the comment above
 * the test and in docs/LEGACY-TESTS-ANALYSIS.md. Shared mutable state (`cartCount`) is gone:
 * every test gets a fresh browser context and states its own expectations.
 */
test.describe('legacy suite (fixed)', () => {
  /**
   * WAS: `page.fill(...)` was not awaited (race with the click), a fixed 3s sleep
   *      (`waitForTimeout`) either wasted time or was too short on a slow connection, and
   *      `expect(await locator.isVisible())` is a one-shot check that never retries.
   * NOW: every action is awaited and a web-first assertion retries until the page is ready.
   */
  test(
    'login works',
    { tag: ['@smoke', '@regression'] },
    async ({ loginPage, inventoryPage, page }) => {
      await loginPage.goto();
      await loginPage.login(USERS.standard);

      await expect(inventoryPage.header.pageTitle).toBeVisible();
      await expect(inventoryPage.header.pageTitle).toHaveText('Products');
      await expect(page).toHaveURL(/inventory\.html$/);
    },
  );

  /**
   * WAS: module-level `cartCount` shared between tests. It is mutated by two tests, so the
   *      result depended on order, on repeat runs and on how tests spread over workers
   *      (each worker has its own copy). A positional XPath (`div[1]/div[3]/button`) broke
   *      on any layout change, and `textContent()` does not wait for the badge.
   * NOW: no shared state - the expectation is a literal 1 because every test starts with an
   *      empty cart. The button is found by its stable data-test id and the badge assertion
   *      is web-first.
   */
  test(
    'add item to cart',
    { tag: ['@smoke', '@regression'] },
    async ({ loginPage, inventoryPage }) => {
      await loginPage.loginAs(USERS.standard);
      await expect(inventoryPage.items).toHaveCount(6);

      await inventoryPage.addToCart(PRODUCTS.backpack);

      await expect(inventoryPage.header.cartBadge).toHaveText('1');
      await expect(inventoryPage.removeButton(PRODUCTS.backpack)).toBeVisible();
    },
  );

  /**
   * WAS: the test clicked two "add" buttons but never opened the cart, so `.cart_item`
   *      (which only exists on the cart page) was always 0 - and the assertion
   *      `>= 0` can never fail, so the test passed even with an empty cart.
   * NOW: it opens the cart page and asserts the exact count AND the exact items. This user
   *      (performance_glitch_user) renders slowly after login (~5s), so the first wait is
   *      given an explicit, generous timeout instead of a sleep.
   */
  test(
    'cart has two items',
    { tag: '@regression' },
    async ({ loginPage, inventoryPage, cartPage }) => {
      await loginPage.loginAs(USERS.performanceGlitch);
      await expect(inventoryPage.items.first()).toBeVisible({ timeout: 20_000 });

      await inventoryPage.addToCart(PRODUCTS.backpack);
      await inventoryPage.addToCart(PRODUCTS.bikeLight);
      await inventoryPage.header.openCart();

      await expect(cartPage.items).toHaveCount(2);
      await expect(cartPage.itemNames).toHaveText([
        PRODUCTS.backpack.name,
        PRODUCTS.bikeLight.name,
      ]);
      await expect(cartPage.header.cartBadge).toHaveText('2');
    },
  );

  /**
   * WAS: only asserted `prices.length > 0`, true whether or not sorting works. It also read
   *      the prices with `allTextContents()`, which does not wait for the re-sort.
   * NOW: compares the full list of prices, in order, against what the catalogue says the
   *      low-to-high order must be. The array form of toHaveText retries until it matches,
   *      and fails if the order is wrong.
   */
  test(
    'sort by price low to high',
    { tag: ['@smoke', '@regression'] },
    async ({ loginPage, inventoryPage }) => {
      await loginPage.loginAs(USERS.standard);
      await expect(inventoryPage.items).toHaveCount(6);

      await inventoryPage.sortBy('lohi');

      const expected = expectedOrder('lohi').map((p) => formatCents(p.priceCents));
      await expect(inventoryPage.itemPrices).toHaveText(expected);
    },
  );
});
