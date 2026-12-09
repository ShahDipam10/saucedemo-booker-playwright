import { test, expect } from '../../src/fixtures/ui.fixtures';
import { LOGGED_OUT_STATE, LOGIN_CAPABLE_USERS, USERS } from '../../src/data/users';

// Login tests must start from a logged-out browser, so opt out of the project's storageState.
test.use({ storageState: LOGGED_OUT_STATE });

test.describe('Login', () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.goto();
  });

  test(
    'standard user can log in and lands on the products page',
    { tag: ['@smoke', '@regression'] },
    async ({ loginPage, inventoryPage, page }) => {
      await loginPage.login(USERS.standard);

      await expect(page).toHaveURL(/\/inventory\.html$/);
      await expect(inventoryPage.header.pageTitle).toHaveText('Products');
      await expect(inventoryPage.items).toHaveCount(6);
    },
  );

  // problem_user and performance_glitch_user are *allowed* to log in; their defects are
  // elsewhere (see tests/exploratory). performance_glitch_user needs ~5s to render.
  for (const user of LOGIN_CAPABLE_USERS.filter((u) => u !== USERS.standard)) {
    test(`${user} can log in`, { tag: '@regression' }, async ({ loginPage, inventoryPage }) => {
      await loginPage.login(user);

      await expect(inventoryPage.header.pageTitle).toHaveText('Products', { timeout: 20_000 });
    });
  }

  test(
    'locked out user is rejected with a clear message',
    { tag: ['@smoke', '@regression'] },
    async ({ loginPage, page }) => {
      await loginPage.login(USERS.lockedOut);

      await expect(loginPage.errorMessage).toHaveText(
        'Epic sadface: Sorry, this user has been locked out.',
      );
      await expect(page).not.toHaveURL(/inventory/);
    },
  );

  test('wrong password is rejected', { tag: '@regression' }, async ({ loginPage, page }) => {
    await loginPage.login(USERS.standard, 'definitely-wrong');

    await expect(loginPage.errorMessage).toHaveText(
      'Epic sadface: Username and password do not match any user in this service',
    );
    await expect(page).not.toHaveURL(/inventory/);
  });

  test('unknown user is rejected', { tag: '@regression' }, async ({ loginPage }) => {
    await loginPage.login('no_such_user');

    await expect(loginPage.errorMessage).toContainText('do not match any user');
  });

  test('username is required', { tag: '@regression' }, async ({ loginPage }) => {
    await loginPage.passwordInput.fill('secret_sauce');
    await loginPage.loginButton.click();

    await expect(loginPage.errorMessage).toHaveText('Epic sadface: Username is required');
  });

  test('password is required', { tag: '@regression' }, async ({ loginPage }) => {
    await loginPage.usernameInput.fill(USERS.standard);
    await loginPage.loginButton.click();

    await expect(loginPage.errorMessage).toHaveText('Epic sadface: Password is required');
  });

  test(
    'protected pages redirect an anonymous visitor to login',
    { tag: '@regression' },
    async ({ loginPage, inventoryPage, page }) => {
      await inventoryPage.goto();

      await expect(page).toHaveURL('/');
      await expect(loginPage.loginButton).toBeVisible();
      await expect(loginPage.errorMessage).toContainText(
        "You can only access '/inventory.html' when you are logged in.",
      );
    },
  );
});
