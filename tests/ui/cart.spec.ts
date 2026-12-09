import { test, expect } from '../../src/fixtures/ui.fixtures';
import { PRODUCTS } from '../../src/data/products';
import { formatCents } from '../../src/utils/money';
import { addProducts, openCartWith } from '../../src/utils/flows';

const { backpack, bikeLight, onesie, boltTShirt } = PRODUCTS;

test.describe('Cart', () => {
  test.beforeEach(async ({ inventoryPage }) => {
    await inventoryPage.goto();
    await expect(inventoryPage.items).toHaveCount(6);
  });

  test(
    'a new session starts with an empty cart',
    { tag: '@regression' },
    async ({ inventoryPage }) => {
      await expect(inventoryPage.header.cartBadge).toBeHidden();
    },
  );

  test(
    'adding a product updates the badge and the button',
    { tag: ['@smoke', '@regression'] },
    async ({ inventoryPage }) => {
      await inventoryPage.addToCart(backpack);

      await expect(inventoryPage.header.cartBadge).toHaveText('1');
      await expect(inventoryPage.removeButton(backpack)).toHaveText('Remove');
      await expect(inventoryPage.addToCartButton(backpack)).toBeHidden();
    },
  );

  test(
    'badge count follows the number of products added',
    { tag: '@regression' },
    async ({ inventoryPage }) => {
      await addProducts(inventoryPage, [backpack, bikeLight, onesie]);

      await expect(inventoryPage.header.cartBadge).toHaveText('3');
    },
  );

  test(
    'removing a product from the inventory page updates the badge',
    { tag: '@regression' },
    async ({ inventoryPage }) => {
      await addProducts(inventoryPage, [backpack, bikeLight]);
      await expect(inventoryPage.header.cartBadge).toHaveText('2');

      await inventoryPage.removeFromCart(backpack);

      await expect(inventoryPage.header.cartBadge).toHaveText('1');
      await expect(inventoryPage.addToCartButton(backpack)).toBeVisible();
      await expect(inventoryPage.removeButton(bikeLight)).toBeVisible();
    },
  );

  test(
    'removing the last product hides the badge',
    { tag: '@regression' },
    async ({ inventoryPage }) => {
      await inventoryPage.addToCart(onesie);
      await expect(inventoryPage.header.cartBadge).toHaveText('1');

      await inventoryPage.removeFromCart(onesie);

      await expect(inventoryPage.header.cartBadge).toBeHidden();
    },
  );

  test(
    'cart page lists exactly the products added, with price and quantity',
    { tag: ['@smoke', '@regression'] },
    async ({ inventoryPage, cartPage }) => {
      const chosen = [backpack, boltTShirt];
      await openCartWith(inventoryPage, cartPage, chosen);

      await expect(cartPage.items).toHaveCount(chosen.length);
      await expect(cartPage.itemNames).toHaveText(chosen.map((p) => p.name));
      await expect(cartPage.itemPrices).toHaveText(chosen.map((p) => formatCents(p.priceCents)));
      await expect(cartPage.itemQuantities).toHaveText(['1', '1']);
      await expect(cartPage.header.cartBadge).toHaveText(String(chosen.length));
    },
  );

  test(
    'removing a product on the cart page removes only that product',
    { tag: '@regression' },
    async ({ inventoryPage, cartPage }) => {
      await openCartWith(inventoryPage, cartPage, [backpack, bikeLight, onesie]);

      await cartPage.remove(bikeLight);

      await expect(cartPage.itemNames).toHaveText([backpack.name, onesie.name]);
      await expect(cartPage.header.cartBadge).toHaveText('2');
    },
  );

  test(
    'removing everything leaves an empty cart',
    { tag: '@regression' },
    async ({ inventoryPage, cartPage }) => {
      await openCartWith(inventoryPage, cartPage, [onesie]);

      await cartPage.remove(onesie);

      await expect(cartPage.items).toHaveCount(0);
      await expect(cartPage.header.cartBadge).toBeHidden();
    },
  );

  test(
    '"Continue Shopping" returns to the products page and keeps the cart',
    { tag: '@regression' },
    async ({ inventoryPage, cartPage, page }) => {
      await openCartWith(inventoryPage, cartPage, [backpack]);

      await cartPage.continueShoppingButton.click();

      await expect(page).toHaveURL(/\/inventory\.html$/);
      await expect(inventoryPage.removeButton(backpack)).toBeVisible();
      await expect(inventoryPage.header.cartBadge).toHaveText('1');
    },
  );
});

test.describe('Cart persistence across reloads', () => {
  test(
    'inventory page keeps badge and button state after a reload',
    { tag: ['@smoke', '@regression'] },
    async ({ inventoryPage, page }) => {
      await inventoryPage.goto();
      await addProducts(inventoryPage, [backpack, onesie]);
      await expect(inventoryPage.header.cartBadge).toHaveText('2');

      await page.reload();

      await expect(inventoryPage.header.cartBadge).toHaveText('2');
      await expect(inventoryPage.removeButton(backpack)).toBeVisible();
      await expect(inventoryPage.removeButton(onesie)).toBeVisible();
      await expect(inventoryPage.addToCartButton(bikeLight)).toBeVisible();
    },
  );

  test(
    'cart page keeps its contents after a reload',
    { tag: '@regression' },
    async ({ inventoryPage, cartPage, page }) => {
      await openCartWith(inventoryPage, cartPage, [backpack, boltTShirt]);

      await page.reload();

      await expect(cartPage.itemNames).toHaveText([backpack.name, boltTShirt.name]);
      await expect(cartPage.header.cartBadge).toHaveText('2');
    },
  );

  test(
    'cart contents survive navigating away and back',
    { tag: '@regression' },
    async ({ inventoryPage, cartPage, page }) => {
      await openCartWith(inventoryPage, cartPage, [bikeLight]);

      await page.goto('/inventory.html');
      await cartPage.goto();

      await expect(cartPage.itemNames).toHaveText([bikeLight.name]);
    },
  );
});
