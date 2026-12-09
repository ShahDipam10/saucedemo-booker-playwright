# Task 3: legacy tests - diagnosis, fixes and results

Original code: [`tests/legacy/legacy-original.ts`](../tests/legacy/legacy-original.ts) (verbatim; not run by default).
Corrected code: [`tests/legacy/legacy-fixed.spec.ts`](../tests/legacy/legacy-fixed.spec.ts).

## What was wrong (and how I know)

I label each point as **observed** (reproduced by running the original) or **by code reading** (clear from the
source but not reproducible in isolation on today's site).

### 1. `login works` - fails intermittently, especially on slow connections

- `page.fill()` is **not awaited** for username and password, so the click can fire before the fields are filled
  (a race), and a fixed `waitForTimeout(3000)` is both too slow on a fast connection and too short on a slow one.
- `expect(await locator.isVisible()).toBe(true)` evaluates **once**; it never retries.
- **Observed:** with `--repeat-each=10 --workers=4` the original passed only **1 of 10** and failed 9 with
  `Expected: true / Received: false`.
- **Fix:** await every action; use the web-first `await expect(locator).toBeVisible()` / `toHaveText()` which retries
  until the page is ready; no sleeps.

### 2. `add item to cart` - passes alone, fails in a different order or alongside others

- Module-level `let cartCount` is mutated by this test **and** by `cart has two items`, and each worker process has
  its own copy. The expected badge value therefore depends on test order, repeat count and worker allocation
  (**by code reading**: every `--repeat-each` repetition in the same worker increments it, so the second run expects
  badge "2" while the app, with a fresh context, shows "1").
- The positional XPath `//div[@class='inventory_list']/div[1]/div[3]/button` is brittle. **Observed:** it matches
  **0 elements on today's site** (each item only has 2 child `div`s), so the click timed out after 30 s in
  **10 of 10** runs. This hides the shared-state problem behind a locator failure - which is itself a good
  illustration of why positional locators should be avoided.
- `textContent()` does not wait for the badge to appear.
- **Fix:** delete shared state (every test gets a fresh browser context and an empty cart, so the expectation is a
  literal `'1'`); locate the button by its stable `data-test` id; use `toHaveText`.

### 3. `cart has two items` - always passes, even if the cart is empty

- The test adds two products but **never opens the cart page**, and `.cart_item` only exists on the cart page, so
  the count is always 0. The assertion `toBeGreaterThanOrEqual(0)` is true for every possible count, so it
  **cannot fail**. (`cartCount = 2` is also assigned and never used.) **Observed:** passed 10 of 10.
- It uses `performance_glitch_user`, which takes ~5 s to complete login, without waiting for the inventory.
- **Fix:** open the cart, assert `toHaveCount(2)` **and** the exact product names and the badge; wait for the
  inventory explicitly (with a longer, justified timeout) instead of sleeping.

### 4. `sort by price low to high` - passes even if sorting is broken

- It only asserts `prices.length > 0` (true for any list, sorted or not), and `allTextContents()` does not wait
  for the re-sort. **Observed:** passed 10 of 10 - it would also pass if the sort did nothing, as it does for
  `problem_user` (see BUG/OBS reports).
- **Fix:** compare the full ordered list of prices to the order computed from an independent catalogue;
  `toHaveText([...])` with an array retries until the order matches and fails if it is wrong.

## Results

Command required by the brief: `npx playwright test tests/legacy --repeat-each=10 --workers=4`

| Version           | Tests run | Passed | Failed | Notes                                                                 |
| ----------------- | --------- | ------ | ------ | --------------------------------------------------------------------- |
| Original (before) | 40        | 21     | 19     | login 1/10 pass; add-to-cart 0/10; the other two "pass" meaninglessly |
| Fixed (after)     | 40        | **40** | 0      | 4 tests x 10 repeats, 4 workers, ~1.4 minutes                         |

Original run: `npm run test:legacy:original`. Note that 21 "passes" in the original is misleading: 20 of them are
the two tests that **cannot fail** (`cart has two items`, `sort by price`).

## Two practices I will follow to avoid these problems

1. **Only web-first assertions, enforced by tooling.** Use `await expect(locator)...` (auto-retrying) instead of
   reading a value and asserting on it, and turn on `@typescript-eslint/no-floating-promises` and
   `playwright/no-wait-for-timeout` in lint so un-awaited calls and sleeps fail the build rather than a code review.
2. **Every test owns its state and proves it can fail.** No shared mutable variables between tests (rely on fresh
   contexts / storageState / fixtures), assert specific expected values (exact order, exact count, exact text) rather
   than `>= 0` or `length > 0`, and run new tests with `--repeat-each` and in random order before merging.
