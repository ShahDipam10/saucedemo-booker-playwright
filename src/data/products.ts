/**
 * Product catalogue of Sauce Demo, used as an independent TEST ORACLE.
 *
 * Verified against the live site (see docs/EXPLORATION-NOTES.md). Prices are kept in
 * integer cents so that totals are never subject to floating-point error.
 * The array is in the site's default (A-Z) order.
 */
export interface Product {
  /** The suffix the site uses in data-test ids, e.g. add-to-cart-<slug>. */
  readonly slug: string;
  readonly name: string;
  readonly priceCents: number;
}

export const PRODUCTS = {
  backpack: { slug: 'sauce-labs-backpack', name: 'Sauce Labs Backpack', priceCents: 2999 },
  bikeLight: { slug: 'sauce-labs-bike-light', name: 'Sauce Labs Bike Light', priceCents: 999 },
  boltTShirt: {
    slug: 'sauce-labs-bolt-t-shirt',
    name: 'Sauce Labs Bolt T-Shirt',
    priceCents: 1599,
  },
  fleeceJacket: {
    slug: 'sauce-labs-fleece-jacket',
    name: 'Sauce Labs Fleece Jacket',
    priceCents: 4999,
  },
  onesie: { slug: 'sauce-labs-onesie', name: 'Sauce Labs Onesie', priceCents: 799 },
  redTShirt: {
    slug: 'test.allthethings()-t-shirt-(red)',
    name: 'Test.allTheThings() T-Shirt (Red)',
    priceCents: 1599,
  },
} as const satisfies Record<string, Product>;

/** Whole catalogue in the site's default A-Z order. */
export const CATALOGUE: readonly Product[] = [
  PRODUCTS.backpack,
  PRODUCTS.bikeLight,
  PRODUCTS.boltTShirt,
  PRODUCTS.fleeceJacket,
  PRODUCTS.onesie,
  PRODUCTS.redTShirt,
];

export type SortOption = 'az' | 'za' | 'lohi' | 'hilo';

/**
 * Computes the order the catalogue SHOULD appear in for a sort option.
 * Array.prototype.sort is stable, so equal prices keep their A-Z order
 * (the behaviour observed on the site for the two $15.99 items).
 */
export function expectedOrder(option: SortOption): Product[] {
  const items = [...CATALOGUE];
  switch (option) {
    case 'az':
      return items.sort((a, b) => a.name.localeCompare(b.name));
    case 'za':
      return items.sort((a, b) => b.name.localeCompare(a.name));
    case 'lohi':
      return items.sort((a, b) => a.priceCents - b.priceCents);
    case 'hilo':
      return items.sort((a, b) => b.priceCents - a.priceCents);
  }
}
