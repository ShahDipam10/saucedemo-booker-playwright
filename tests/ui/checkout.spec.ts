import { test, expect } from '../../src/fixtures/ui.fixtures';
import { CATALOGUE, PRODUCTS, type Product } from '../../src/data/products';
import { calculateTotals, formatCents } from '../../src/utils/money';
import { openCartWith } from '../../src/utils/flows';

const BUYER = { firstName: 'Dipam', lastName: 'Shah', postalCode: '380001' };

interface Scenario {
  title: string;
  products: readonly Product[];
  tags: string[];
}

const SCENARIOS: readonly Scenario[] = [
  { title: 'single item', products: [PRODUCTS.onesie], tags: ['@smoke', '@regression'] },
  {
    title: 'two items',
    products: [PRODUCTS.backpack, PRODUCTS.bikeLight],
    tags: ['@regression'],
  },
  // Chosen so that tax needs rounding: 8% of $15.99 + $15.99 = $2.5584 -> $2.56
  {
    title: 'two items with identical prices (rounding)',
    products: [PRODUCTS.boltTShirt, PRODUCTS.redTShirt],
    tags: ['@regression'],
  },
  { title: 'the whole catalogue', products: CATALOGUE, tags: ['@regression'] },
];

test.describe('Checkout - happy path with price verification', () => {
  for (const { title, products, tags } of SCENARIOS) {
    test(
      `completes an order and shows correct item total, tax and total: ${title}`,
      { tag: tags },
      async ({
        inventoryPage,
        cartPage,
        checkoutInfoPage,
        checkoutOverviewPage,
        checkoutCompletePage,
        page,
      }) => {
        // Expected values come from the independent catalogue oracle, NOT from the page under test.
        const expected = calculateTotals(products.map((p) => p.priceCents));

        await openCartWith(inventoryPage, cartPage, products);
        await cartPage.checkout();
        await checkoutInfoPage.submit(BUYER);

        await expect(page).toHaveURL(/checkout-step-two\.html$/);
        await expect(checkoutOverviewPage.itemNames).toHaveText(products.map((p) => p.name));
        await expect(checkoutOverviewPage.itemPrices).toHaveText(
          products.map((p) => formatCents(p.priceCents)),
        );
        await expect(checkoutOverviewPage.subtotalLabel).toHaveText(
          `Item total: ${formatCents(expected.subtotal)}`,
        );
        await expect(checkoutOverviewPage.taxLabel).toHaveText(`Tax: ${formatCents(expected.tax)}`);
        await expect(checkoutOverviewPage.totalLabel).toHaveText(
          `Total: ${formatCents(expected.total)}`,
        );

        await checkoutOverviewPage.finish();

        await expect(page).toHaveURL(/checkout-complete\.html$/);
        await expect(checkoutCompletePage.heading).toHaveText('Thank you for your order!');
        await expect(checkoutCompletePage.message).toContainText('Your order has been dispatched');
        // A completed order empties the cart.
        await expect(cartPage.header.cartBadge).toBeHidden();
      },
    );
  }

  test(
    'overview shows payment and shipping information',
    { tag: '@regression' },
    async ({ inventoryPage, cartPage, checkoutInfoPage, checkoutOverviewPage }) => {
      await openCartWith(inventoryPage, cartPage, [PRODUCTS.onesie]);
      await cartPage.checkout();
      await checkoutInfoPage.submit(BUYER);

      await expect(checkoutOverviewPage.paymentInfo).toHaveText('SauceCard #31337');
      await expect(checkoutOverviewPage.shippingInfo).toHaveText('Free Pony Express Delivery!');
    },
  );

  test(
    '"Back Home" after an order returns to an empty-cart products page',
    { tag: '@regression' },
    async ({
      inventoryPage,
      cartPage,
      checkoutInfoPage,
      checkoutOverviewPage,
      checkoutCompletePage,
      page,
    }) => {
      await openCartWith(inventoryPage, cartPage, [PRODUCTS.bikeLight]);
      await cartPage.checkout();
      await checkoutInfoPage.submit(BUYER);
      await checkoutOverviewPage.finish();

      await checkoutCompletePage.backHomeButton.click();

      await expect(page).toHaveURL(/\/inventory\.html$/);
      await expect(inventoryPage.header.cartBadge).toBeHidden();
      await expect(inventoryPage.addToCartButton(PRODUCTS.bikeLight)).toBeVisible();
    },
  );
});
