import { test as setup, expect } from '../../src/fixtures/ui.fixtures';
import { LOGIN_CAPABLE_USERS, authFile } from '../../src/data/users';

/**
 * Logs in once per user through the real UI and saves the browser state so the
 * functional tests can start already authenticated (fast + independent).
 *
 * Sauce Demo authenticates with a `session-username` cookie, so storageState
 * captures everything needed. The cart lives in localStorage and is EMPTY at this
 * point, so every test that loads this state starts with an empty cart.
 */
for (const user of LOGIN_CAPABLE_USERS) {
  setup(`authenticate ${user}`, async ({ loginPage, inventoryPage, page }) => {
    await loginPage.loginAs(user);
    // performance_glitch_user needs ~5s to render the inventory, hence the generous wait.
    await expect(inventoryPage.items.first()).toBeVisible({ timeout: 20_000 });
    await page.context().storageState({ path: authFile(user) });
  });
}
