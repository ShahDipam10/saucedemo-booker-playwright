# QA Automation Assignment - Playwright + TypeScript

UI tests for [Sauce Demo](https://www.saucedemo.com), API tests for
[Restful-Booker](https://restful-booker.herokuapp.com), a diagnosis and fix of four unreliable ("flaky")
legacy tests, and documented exploratory findings with evidence.

**Author:** Dipam Shah

| Area                         | Where                                                                                  |
| ---------------------------- | -------------------------------------------------------------------------------------- |
| Task 1 - UI automation       | [`tests/ui`](tests/ui), [`src/pages`](src/pages), [`src/fixtures`](src/fixtures)       |
| Task 2 - API automation      | [`tests/api`](tests/api), [`src/api`](src/api)                                         |
| Task 3 - Flaky tests         | [`tests/legacy`](tests/legacy), [analysis](docs/LEGACY-TESTS-ANALYSIS.md)              |
| Task 4 - Exploratory testing | [`docs/bugs`](docs/bugs), [`tests/exploratory`](tests/exploratory)                     |
| Bonus - CI + lint            | [`.github/workflows/playwright.yml`](.github/workflows/playwright.yml), `npm run lint` |

## At a glance (full run on 2026-12-09, Chromium, Windows 11)

| Suite                          | Tests | Result                                                      |
| ------------------------------ | ----- | ----------------------------------------------------------- |
| UI (`tests/ui`) + auth setup   | 46    | all pass                                                    |
| API (`tests/api`)              | 38    | all pass                                                    |
| Legacy, fixed (`tests/legacy`) | 4     | all pass; **40/40** under `--repeat-each=10 --workers=4`    |
| Exploratory known defects      | 7     | pass (each is an expected failure, see below)               |
| **Whole suite**                | 95    | **92 passed, 3 skipped (evidence capture, opt-in), ~1 min** |

Tags: `@smoke` (22 tests, fast confidence check) is a subset of `@regression` (75 tests). Plus `@defect`,
`@observation`, `@evidence`.

## Setup

Requirements: **Node.js 20+** (developed on 20.13) and Git.

```bash
git clone <this-repo-url>
cd saucedemo-booker-playwright
npm ci
npx playwright install chromium        # add --with-deps on Linux CI
```

No credentials or `.env` file are needed: the demo credentials are the public ones published by the two systems and
live in [`src/config/env.ts`](src/config/env.ts), where every value can be overridden by an environment variable
(`SAUCE_BASE_URL`, `BOOKER_BASE_URL`, `BOOKER_USERNAME`, ...).

## Running the tests

| Goal                                    | Command                                                              |
| --------------------------------------- | -------------------------------------------------------------------- |
| Everything                              | `npm test`                                                           |
| Smoke subset                            | `npm run test:smoke` (= `playwright test --grep @smoke`)             |
| Regression subset                       | `npm run test:regression`                                            |
| UI only / API only                      | `npm run test:ui` / `npm run test:api`                               |
| Task 3 repeat check (as in the brief)   | `npx playwright test tests/legacy --repeat-each=10 --workers=4`      |
| Show the ORIGINAL legacy tests failing  | `npm run test:legacy:original`                                       |
| Known-defect checks                     | `npm run test:exploratory`                                           |
| Regenerate screenshots/timings for bugs | `npm run evidence`                                                   |
| Typecheck + lint + format check         | `npm run verify` (individually: `typecheck`, `lint`, `format:check`) |
| Open the last HTML report               | `npm run report`                                                     |

## Design decisions

- **Page Object Model with composition and fixtures.** One class per page (`LoginPage`, `InventoryPage`, `CartPage`,
  `CheckoutInfoPage`, `CheckoutOverviewPage`, `CheckoutCompletePage`) plus a shared `Header` component. Page objects
  expose locators and _actions_ but contain **no assertions** - a reader of a test sees exactly what is verified.
  They are provided to tests through Playwright fixtures, so each test gets its own instances.
- **Locators:** `getByTestId` (configured to the site's `data-test` attribute). They are stable, intention-revealing and
  immune to layout/CSS changes - the opposite of the positional XPath in the legacy tests.
- **Web-first assertions only; no sleeps.** `await expect(locator)...` retries until true. Lists are verified with the
  array form (`toHaveText([...])`) so **order** is checked (sorting, cart contents), not just presence. ESLint forbids
  `waitForTimeout` and un-awaited promises.
- **Independent oracle for expected values.** Expected sort orders, line items and totals come from a small catalogue
  ([`src/data/products.ts`](src/data/products.ts)) and **integer-cent** money helpers
  ([`src/utils/money.ts`](src/utils/money.ts)), never from the page under test. Totals are computed as
  subtotal + 8% tax (rounded to the cent) and checked with four basket sizes, including one chosen so tax needs rounding.
- **Authentication with `storageState`.** A `ui-setup` project logs in once per user through the real UI and saves
  `.auth/<user>.json` (git-ignored). Functional tests start logged in. The cart is stored in `localStorage` and is
  empty in that saved state, and every test gets a fresh context, so tests stay independent and order-free. Login tests
  explicitly opt out of the saved state.
- **API layer.** `BookingClient` is a thin typed wrapper (URLs, headers, auth modes) that returns raw `APIResponse`s so
  negative tests can assert on status. Response **structure** is validated with Zod schemas
  ([`src/api/schemas.ts`](src/api/schemas.ts)); important **field values** are asserted explicitly. One auth token is
  created per worker, not per test, to be gentle on a shared public API.
- **Isolated, self-cleaning API data.** Every record gets a unique last name (`QA-xxxxxxxx`). The `booking` fixture
  creates a booking and its teardown deletes it even when the test fails; `trackForCleanup` covers records a test
  creates itself. After a full run I checked the live system and found no leftover records.
- **Invariant tests vs characterization tests.** `booking-negative.spec.ts` asserts invariants ("rejected, nothing
  stored, original unchanged") so it will not break if the API is _improved_. The exact odd status codes are pinned
  separately in `api-observations.spec.ts` and classified as _documented_ or _unexpected_ (see
  [`docs/API-OBSERVATIONS.md`](docs/API-OBSERVATIONS.md)).
- **Polite to shared systems.** 4 workers locally, 2 in CI, no load tests, one CI retry (flakes stay visible in the
  report instead of being hidden by many retries).
- **Tooling:** TypeScript strict mode, ESLint (`typescript-eslint` + `eslint-plugin-playwright`), Prettier, EditorConfig.

## Task 3 - Unreliable tests

Full diagnosis: [`docs/LEGACY-TESTS-ANALYSIS.md`](docs/LEGACY-TESTS-ANALYSIS.md). Summary:

| Test                        | What was wrong                                                                                             | Fix                                                                       |
| --------------------------- | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `login works`               | `fill()` not awaited (race), fixed 3 s sleep, one-shot `isVisible()` check                                 | await everything; retrying `toBeVisible`/`toHaveText`                     |
| `add item to cart`          | module-level `cartCount` shared between tests/workers; brittle positional XPath; non-waiting `textContent` | no shared state (literal `'1'`); `data-test` locator; web-first assertion |
| `cart has two items`        | never opens the cart, and `>= 0` can never fail                                                            | open cart; assert exact count **and** product names                       |
| `sort by price low to high` | asserts only `length > 0`                                                                                  | assert the full price list in the expected order                          |

**Result of `npx playwright test tests/legacy --repeat-each=10 --workers=4`:**

|           | Passed    | Failed | Notes                                                              |
| --------- | --------- | ------ | ------------------------------------------------------------------ |
| Original  | 21/40     | 19/40  | login 1/10, add-to-cart 0/10; the other two "pass" but cannot fail |
| **Fixed** | **40/40** | 0      | 4 tests x 10 repeats on 4 workers, ~1.4 min                        |

Honest note: the shared-`cartCount` problem is a diagnosis from code reading. On today's site the original
add-to-cart test fails earlier (its XPath matches nothing), so the shared-state failure itself could not be observed
in isolation. Each point in the analysis is labelled _observed_ or _by code reading_.

**Two practices I would follow to avoid these issues:**

1. Use only web-first assertions and enforce them with lint (`no-floating-promises`, `no-wait-for-timeout`) so
   un-awaited calls and sleeps fail the build, not a code review.
2. Make every test own its state and prove it can fail: no shared mutable variables, exact expected values instead of
   `>= 0` / `length > 0`, and run new tests with `--repeat-each` before merging.

## Task 4 - Exploratory findings

| ID                                                                | User                      | Finding                                                        | Severity     |
| ----------------------------------------------------------------- | ------------------------- | -------------------------------------------------------------- | ------------ |
| [BUG-001](docs/bugs/BUG-001-problem-user-checkout-last-name.md)   | `problem_user`            | Typing in Last Name overwrites First Name; checkout impossible | **Critical** |
| [BUG-002](docs/bugs/BUG-002-performance-glitch-user-ui-freeze.md) | `performance_glitch_user` | Login and sort freeze the page ~5 s (vs ~0.1 s / ~0.02 s)      | **Medium**   |

Three further `problem_user` defects (identical images, sort has no effect, 3 of 6 add-to-cart buttons dead) are in
[`ADDITIONAL-OBSERVATIONS.md`](docs/bugs/ADDITIONAL-OBSERVATIONS.md). Evidence: screenshots and a latency data file in
[`docs/evidence`](docs/evidence), regenerated by `npm run evidence`.

**Automation of the findings** ([`tests/exploratory/known-defects.spec.ts`](tests/exploratory/known-defects.spec.ts)):
each test asserts the _correct_ behaviour and is marked `test.fail()`. It passes while the bug exists and turns red
("expected to fail but passed") when the bug is fixed. Trade-off: `test.fail()` also passes on an unrelated failure
(e.g. network), so the steps before the final assertion are kept minimal and the same flows are covered by green
`standard_user` tests. A subtle lesson recorded in BUG-002: the freeze occurs _inside_ the click, so timing must
include the click itself - my first version of that check wrongly "passed" for exactly this reason.

## API observations (bonus)

Details and evidence: [`docs/API-OBSERVATIONS.md`](docs/API-OBSERVATIONS.md). Not defects, because the docs promise
them: DELETE and `/ping` return **201**; create returns **200**. Reported as unexpected: missing field gives **500**
instead of 400; a non-numeric `totalprice` is accepted and stored as `null`; failed login returns **200**;
PUT/PATCH/DELETE of a missing id return **405** instead of 404; negative prices and checkout-before-checkin accepted.

## CI

[`.github/workflows/playwright.yml`](.github/workflows/playwright.yml): on push/PR/manual/nightly it runs typecheck,
lint and format check, then the full Playwright suite on Ubuntu, and uploads the HTML report (and traces/videos on
failure) as artifacts. Manual runs accept a tag filter (e.g. `@smoke`). Dependabot keeps npm packages and actions
current. _The workflow has been written but can only be proven by running it on GitHub; the same commands pass locally._

## Known gaps and assumptions

- Chromium only. Adding Firefox/WebKit is a one-line project entry in `playwright.config.ts`, but multiplies traffic
  to shared demo systems, so I did not.
- Both targets are public, shared and can change. Expected values (prices, 8% tax, error texts) were verified on
  2026-12-09; if Sauce Demo changes, `src/data/products.ts` is the single place to update.
- Restful-Booker resets itself periodically; if that happens in the middle of a run a test could see its booking
  vanish. I did not observe it, and did not add retry logic for it.
- Logout via the burger menu is not covered (not requested; one exploration click on it timed out and I did not
  investigate).
- Severity ratings are my judgement and are explained in each report. BUG-002's account is an intentional demo persona,
  so the behaviour may be by design (noted in the report).
- ESLint is pinned to v9 because v10 needs Node >= 20.19 and this was developed on Node 20.13; TypeScript is pinned to
  6.0.x because `typescript-eslint` does not yet support 7.x.
- No visual/accessibility testing, no cross-browser runs, no load testing (explicitly asked not to).

## AI assistance

I used **Claude Code (Anthropic)** as a pairing tool for this assignment. It helped with exploring the two systems,
drafting the framework, tests and documentation. I specified the approach, reviewed every file, and ran everything
myself against the live systems; each claim in the bug reports and the legacy analysis was checked against real
runs (including correcting a few of the assistant's early assumptions, e.g. the shape of the performance defect).
I can explain every part of the code in the technical interview.

## Project layout

```
src/
  api/          BookingClient + Zod schemas
  components/   Header
  config/       env (URLs, demo credentials; overridable)
  data/         users, product catalogue (oracle), booking factory
  fixtures/     ui.fixtures.ts, api.fixtures.ts
  pages/        page objects
  utils/        money helpers, flow helpers
tests/
  setup/        auth.setup.ts (storageState per user)
  ui/           login, sorting, cart (+reload), checkout, checkout validation
  api/          auth, CRUD, negative, observations
  legacy/       legacy-original.ts (verbatim, not run) + legacy-fixed.spec.ts
  exploratory/  known-defects (test.fail) + evidence capture
docs/           bug reports, evidence, analyses
```
