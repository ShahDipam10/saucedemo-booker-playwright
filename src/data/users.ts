import path from 'node:path';
import { env } from '../config/env';

export const USERS = {
  standard: 'standard_user',
  lockedOut: 'locked_out_user',
  problem: 'problem_user',
  performanceGlitch: 'performance_glitch_user',
} as const;

export type SauceUser = (typeof USERS)[keyof typeof USERS];

export const PASSWORD = env.saucePassword;

/** Users that are expected to be able to log in (everyone except locked_out_user). */
export const LOGIN_CAPABLE_USERS: readonly SauceUser[] = [
  USERS.standard,
  USERS.problem,
  USERS.performanceGlitch,
];

/** Where the auth setup project stores the logged-in browser state for a user. */
export const authFile = (user: SauceUser): string =>
  path.join(__dirname, '..', '..', '.auth', `${user}.json`);

/** An explicitly empty state, for tests that must start logged out. */
export const LOGGED_OUT_STATE: { cookies: never[]; origins: never[] } = {
  cookies: [],
  origins: [],
};
