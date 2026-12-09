/**
 * Central, environment-overridable configuration.
 *
 * Every value has a default so the suite runs out-of-the-box against the two
 * public demo systems. The credentials below are the PUBLISHED demo credentials
 * (shown on the Sauce Demo login page and in the Restful-Booker API docs) - they
 * are not secrets. They can still be overridden through environment variables.
 */
export const env = {
  sauceBaseUrl: process.env.SAUCE_BASE_URL ?? 'https://www.saucedemo.com',
  saucePassword: process.env.SAUCE_PASSWORD ?? 'secret_sauce',
  bookerBaseUrl: process.env.BOOKER_BASE_URL ?? 'https://restful-booker.herokuapp.com',
  bookerUsername: process.env.BOOKER_USERNAME ?? 'admin',
  bookerPassword: process.env.BOOKER_PASSWORD ?? 'password123',
} as const;
