import { test, expect } from '../../src/fixtures/ui.fixtures';
import { expectedOrder, type SortOption } from '../../src/data/products';
import { formatCents } from '../../src/utils/money';

const SORT_OPTIONS: ReadonlyArray<{ option: SortOption; label: string }> = [
  { option: 'az', label: 'Name (A to Z)' },
  { option: 'za', label: 'Name (Z to A)' },
  { option: 'lohi', label: 'Price (low to high)' },
  { option: 'hilo', label: 'Price (high to low)' },
];

test.describe('Product sorting', () => {
  test.beforeEach(async ({ inventoryPage }) => {
    await inventoryPage.goto();
    await expect(inventoryPage.items).toHaveCount(6);
  });

  for (const { option, label } of SORT_OPTIONS) {
    test(
      `sort by ${label} orders the products correctly`,
      { tag: option === 'lohi' ? ['@smoke', '@regression'] : '@regression' },
      async ({ inventoryPage }) => {
        const expected = expectedOrder(option);

        await inventoryPage.sortBy(option);

        // Web-first array assertions: they retry until the DOM matches the expected ORDER,
        // so they cannot pass on an unsorted list and need no fixed waits.
        await expect(inventoryPage.itemNames).toHaveText(expected.map((p) => p.name));
        await expect(inventoryPage.itemPrices).toHaveText(
          expected.map((p) => formatCents(p.priceCents)),
        );
      },
    );
  }

  test(
    'sorting does not add or drop products',
    { tag: '@regression' },
    async ({ inventoryPage }) => {
      await inventoryPage.sortBy('hilo');

      await expect(inventoryPage.items).toHaveCount(6);
      await expect(inventoryPage.sortDropdown).toHaveValue('hilo');
    },
  );
});
