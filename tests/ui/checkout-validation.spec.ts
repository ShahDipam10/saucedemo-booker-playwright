import { test, expect } from '../../src/fixtures/ui.fixtures';
import { PRODUCTS } from '../../src/data/products';
import type { CheckoutDetails } from '../../src/pages/CheckoutInfoPage';
import { openCartWith } from '../../src/utils/flows';

const VALID: CheckoutDetails = { firstName: 'Dipam', lastName: 'Shah', postalCode: '380001' };

interface InvalidCase {
  title: string;
  details: Partial<CheckoutDetails>;
  error: string;
}

const INVALID_CASES: readonly InvalidCase[] = [
  { title: 'all fields empty', details: {}, error: 'Error: First Name is required' },
  {
    title: 'first name missing',
    details: { lastName: VALID.lastName, postalCode: VALID.postalCode },
    error: 'Error: First Name is required',
  },
  {
    title: 'last name missing',
    details: { firstName: VALID.firstName, postalCode: VALID.postalCode },
    error: 'Error: Last Name is required',
  },
  {
    title: 'postal code missing',
    details: { firstName: VALID.firstName, lastName: VALID.lastName },
    error: 'Error: Postal Code is required',
  },
];

test.describe('Checkout form validation', () => {
  test.beforeEach(async ({ inventoryPage, cartPage }) => {
    await openCartWith(inventoryPage, cartPage, [PRODUCTS.onesie]);
    await cartPage.checkout();
  });

  for (const { title, details, error } of INVALID_CASES) {
    test(
      `blocks submission and explains why: ${title}`,
      { tag: title === 'all fields empty' ? ['@smoke', '@regression'] : '@regression' },
      async ({ checkoutInfoPage, page }) => {
        await checkoutInfoPage.submit(details);

        await expect(checkoutInfoPage.errorMessage).toHaveText(error);
        await expect(page).toHaveURL(/checkout-step-one\.html$/);
      },
    );
  }

  test(
    'the error message can be dismissed',
    { tag: '@regression' },
    async ({ checkoutInfoPage }) => {
      await checkoutInfoPage.continue();
      await expect(checkoutInfoPage.errorMessage).toBeVisible();

      await checkoutInfoPage.errorDismissButton.click();

      await expect(checkoutInfoPage.errorMessage).toBeHidden();
    },
  );

  test(
    'entered values are kept after a validation error',
    { tag: '@regression' },
    async ({ checkoutInfoPage }) => {
      await checkoutInfoPage.submit({ firstName: VALID.firstName, postalCode: VALID.postalCode });

      await expect(checkoutInfoPage.errorMessage).toBeVisible();
      await expect(checkoutInfoPage.firstNameInput).toHaveValue(VALID.firstName);
      await expect(checkoutInfoPage.postalCodeInput).toHaveValue(VALID.postalCode);
    },
  );

  test(
    'a corrected form can be submitted after an error',
    { tag: '@regression' },
    async ({ checkoutInfoPage, page }) => {
      await checkoutInfoPage.continue();
      await expect(checkoutInfoPage.errorMessage).toBeVisible();

      await checkoutInfoPage.submit(VALID);

      await expect(page).toHaveURL(/checkout-step-two\.html$/);
    },
  );

  test(
    'Cancel returns to the cart with its contents intact',
    { tag: '@regression' },
    async ({ checkoutInfoPage, cartPage, page }) => {
      await checkoutInfoPage.cancelButton.click();

      await expect(page).toHaveURL(/\/cart\.html$/);
      await expect(cartPage.itemNames).toHaveText([PRODUCTS.onesie.name]);
    },
  );
});
