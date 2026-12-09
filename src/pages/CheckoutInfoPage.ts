import type { Locator, Page } from '@playwright/test';

export interface CheckoutDetails {
  firstName: string;
  lastName: string;
  postalCode: string;
}

/** Checkout step one: "Your Information". */
export class CheckoutInfoPage {
  readonly firstNameInput: Locator;
  readonly lastNameInput: Locator;
  readonly postalCodeInput: Locator;
  readonly continueButton: Locator;
  readonly cancelButton: Locator;
  readonly errorMessage: Locator;
  readonly errorDismissButton: Locator;

  constructor(page: Page) {
    this.firstNameInput = page.getByTestId('firstName');
    this.lastNameInput = page.getByTestId('lastName');
    this.postalCodeInput = page.getByTestId('postalCode');
    this.continueButton = page.getByTestId('continue');
    this.cancelButton = page.getByTestId('cancel');
    this.errorMessage = page.getByTestId('error');
    this.errorDismissButton = page.getByTestId('error-button');
  }

  /** Fills only the fields that are provided, so tests can leave one blank on purpose. */
  async fill(details: Partial<CheckoutDetails>): Promise<void> {
    if (details.firstName !== undefined) await this.firstNameInput.fill(details.firstName);
    if (details.lastName !== undefined) await this.lastNameInput.fill(details.lastName);
    if (details.postalCode !== undefined) await this.postalCodeInput.fill(details.postalCode);
  }

  async continue(): Promise<void> {
    await this.continueButton.click();
  }

  async submit(details: Partial<CheckoutDetails>): Promise<void> {
    await this.fill(details);
    await this.continue();
  }
}
