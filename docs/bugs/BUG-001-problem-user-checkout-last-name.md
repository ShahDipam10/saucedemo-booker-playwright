# BUG-001: problem_user - typing in "Last Name" overwrites "First Name", checkout cannot be completed

|                 |                                                                                                                  |
| --------------- | ---------------------------------------------------------------------------------------------------------------- |
| **Severity**    | **Critical** (for this user)                                                                                     |
| **Component**   | Checkout > Step One "Your Information" (`/checkout-step-one.html`)                                               |
| **User**        | `problem_user` (not reproducible with `standard_user`)                                                           |
| **Environment** | https://www.saucedemo.com, Chromium (Playwright 1.65.2, Desktop Chrome profile), Windows 11, observed 2026-12-09 |
| **Frequency**   | 100% - reproduced 3/3 manual-script runs and in every automated run (`npm run test:exploratory`)                 |
| **Automated**   | `tests/exploratory/known-defects.spec.ts` - `BUG-001`, `BUG-001b` (marked `test.fail()`)                         |

## Severity justification

Checkout is the revenue-critical flow and it is **fully blocked** for this user, for every product, on every
attempt. No workaround was found during testing (testing was not exhaustive). Because the form can never be
validly submitted, no order can be placed. It would be High rather than Critical if `problem_user` were
considered a rare account type; it is rated Critical because the failure is total and silent (the user sees a
misleading "Last Name is required" error although they typed a last name).

## Steps to reproduce

1. Open https://www.saucedemo.com and log in as `problem_user` / `secret_sauce`.
2. Click **Add to cart** on "Sauce Labs Backpack".
3. Open the cart (top-right) and click **Checkout**.
4. In **First Name** type `Alice`.
5. In **Last Name** type `Smith`.
6. In **Zip/Postal Code** type `90210`.
7. Observe the three fields, then click **Continue**.

## Expected behaviour

First Name = `Alice`, Last Name = `Smith`, Postal Code = `90210`. **Continue** proceeds to
"Checkout: Overview".

## Actual behaviour

- After step 5 the **First Name** field contains `Smith` (the value typed into Last Name replaced `Alice`).
- The **Last Name** field stays empty.
- Clicking **Continue** shows `Error: Last Name is required` and the user stays on step one.

## Evidence

| Form after typing                                  | Error after Continue                              |
| -------------------------------------------------- | ------------------------------------------------- |
| ![form](../evidence/bug-001-form-after-typing.png) | ![error](../evidence/bug-001-last-name-error.png) |

Field values recorded by script on 3 independent runs: `first = "Smith"`, `last = ""`, `zip = "90210"`.

## Notes

- `standard_user` and `performance_glitch_user` complete the identical flow correctly (covered by green tests in
  `tests/ui/checkout.spec.ts`), so this is specific to `problem_user`, not to the page itself.
- Likely cause (hypothesis, not confirmed - no source access): the Last Name input's change handler is bound to
  the First Name state.
