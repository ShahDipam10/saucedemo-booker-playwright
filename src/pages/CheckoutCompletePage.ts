import type { Locator, Page } from '@playwright/test';

/** Order confirmation page. */
export class CheckoutCompletePage {
  readonly heading: Locator;
  readonly message: Locator;
  readonly backHomeButton: Locator;

  constructor(page: Page) {
    this.heading = page.getByTestId('complete-header');
    this.message = page.getByTestId('complete-text');
    this.backHomeButton = page.getByTestId('back-to-products');
  }
}
