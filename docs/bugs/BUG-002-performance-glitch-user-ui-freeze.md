# BUG-002: performance_glitch_user - login and product sorting freeze the page for ~5 seconds

|                 |                                                                                                                  |
| --------------- | ---------------------------------------------------------------------------------------------------------------- |
| **Severity**    | **Medium**                                                                                                       |
| **Component**   | Login (`/`) and Products page sorting (`/inventory.html`)                                                        |
| **User**        | `performance_glitch_user` (not reproducible with `standard_user`)                                                |
| **Environment** | https://www.saucedemo.com, Chromium (Playwright 1.65.2, Desktop Chrome profile), Windows 11, observed 2026-12-09 |
| **Frequency**   | 100% - 5/5 measured runs for each action, plus earlier exploratory runs                                          |
| **Automated**   | `tests/exploratory/known-defects.spec.ts` - `BUG-002`, `BUG-002b` (marked `test.fail()`)                         |

## Severity justification

The function still works and the data is correct, so nothing is lost - but a 5 s unresponsive page on the very
first interaction (login) and again on a basic control (sort) is a clear usability and perceived-performance
problem, roughly 40-80x slower (login) and 180-360x slower (sort) than the same actions for `standard_user`. Medium: degraded experience, no data
loss, no blocked flow.

## Steps to reproduce

1. Open https://www.saucedemo.com.
2. Log in as `performance_glitch_user` / `secret_sauce`; note how long until the products appear.
3. Change the sort dropdown to **Price (low to high)**; note how long until the list is re-ordered.
4. Repeat the same two steps as `standard_user` for comparison.

## Expected behaviour

Login and sorting complete in well under a second, as they do for `standard_user`.

## Actual behaviour

The page becomes unresponsive for about 5 seconds on each of these two actions. Other actions
(add to cart, open cart, checkout steps, finish) were fast (under ~120 ms in the exploration runs).

## Evidence (5 runs each, milliseconds, from `docs/evidence/bug-002-latency.json`)

| Action | standard_user       | performance_glitch_user      |
| ------ | ------------------- | ---------------------------- |
| Login  | 123, 66, 65, 81, 76 | 5123, 5105, 5080, 5117, 5088 |
| Sort   | 28, 14, 16, 18, 15  | 5019, 5043, 5020, 5040, 5035 |

Measured from the click / selection until the expected result is visible on screen.

## Notes

- **Measurement caveat (important for anyone automating this):** the freeze happens _inside_ the click/select
  handler (the main thread is blocked), so Playwright's `click()` itself only returns after the delay. A test
  that starts its timer after `click()` returns will wrongly see a fast page. The automated check times the whole
  action. This was learned the hard way: the first version of the check reported the defect as fixed.
- This account is part of the demo's intentional test personas, so the behaviour may be by design. It is still
  reported because the brief asks for findings for this user, the behaviour is reproducible and measurable, and
  "slow" is only acceptable if a real product has a documented performance budget - none is stated here.
