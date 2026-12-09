# Exploration notes (what the framework's oracles are based on)

Facts below were observed on https://www.saucedemo.com on 2026-12-09 before any test was written.

- Locators: the app exposes stable `data-test` attributes (`login-button`, `inventory-item`, `shopping-cart-badge`,
  `add-to-cart-<slug>`, `checkout`, `subtotal-label`, ...). Playwright is configured with
  `testIdAttribute: 'data-test'`, so tests use `page.getByTestId(...)`.
- Auth: a `session-username` cookie. The cart is stored in `localStorage` (`cart-contents`, a JSON array of ids),
  which is why the cart survives page reloads and why a **fresh browser context always starts with an empty cart**.
- Catalogue: 6 products, A-Z default order; prices $29.99, $9.99, $15.99, $49.99, $7.99, $15.99.
  Equal prices keep A-Z order when sorted by price (stable sort).
- Tax: 8% of the item total, rounded to the nearest cent ($129.94 -> $10.40; $7.99 -> $0.64).
- Error texts: `Epic sadface: ...` on login; `Error: First Name / Last Name / Postal Code is required` on checkout.
- **SPA timing:** the URL changes before the next page has rendered, so `waitForURL` alone is not a reliable
  readiness signal; the framework waits on elements (web-first assertions) instead.
- Burger-menu logout: clicking `open-menu` timed out once in an exploration script, so logout is intentionally not
  part of the suite (not investigated further; not required by the brief).
