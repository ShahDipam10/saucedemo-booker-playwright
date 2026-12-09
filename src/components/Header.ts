import type { Locator, Page } from '@playwright/test';

/** The app header that appears on every logged-in page. */
export class Header {
  readonly cartLink: Locator;
  readonly cartBadge: Locator;
  readonly pageTitle: Locator;

  constructor(page: Page) {
    this.cartLink = page.getByTestId('shopping-cart-link');
    this.cartBadge = page.getByTestId('shopping-cart-badge');
    this.pageTitle = page.getByTestId('title');
  }

  async openCart(): Promise<void> {
    await this.cartLink.click();
  }
}
