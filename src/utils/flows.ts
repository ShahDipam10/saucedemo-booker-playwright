import type { Product } from '../data/products';
import type { CartPage } from '../pages/CartPage';
import type { InventoryPage } from '../pages/InventoryPage';

/**
 * Small reusable "arrange" helpers. They only perform actions - assertions stay in
 * the tests so a reader can see what each test actually verifies.
 */
export async function addProducts(
  inventoryPage: InventoryPage,
  products: readonly Product[],
): Promise<void> {
  for (const product of products) {
    await inventoryPage.addToCart(product);
  }
}

export async function openCartWith(
  inventoryPage: InventoryPage,
  cartPage: CartPage,
  products: readonly Product[],
): Promise<void> {
  await inventoryPage.goto();
  await addProducts(inventoryPage, products);
  await inventoryPage.header.openCart();
  await cartPage.items.first().waitFor();
}
