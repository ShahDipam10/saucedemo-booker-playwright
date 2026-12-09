import { test, expect } from '../../src/fixtures/api.fixtures';
import { badCredentialsSchema, tokenResponseSchema } from '../../src/api/schemas';
import { env } from '../../src/config/env';

test.describe('Health and authentication', () => {
  test(
    'health check reports the API is up',
    { tag: ['@smoke', '@regression'] },
    async ({ api }) => {
      const response = await api.ping();

      // The API docs specify 201 Created for /ping, so 201 is the contract here.
      expect(response.status()).toBe(201);
    },
  );

  test('valid credentials return a token', { tag: ['@smoke', '@regression'] }, async ({ api }) => {
    const response = await api.createToken(env.bookerUsername, env.bookerPassword);

    expect(response.status()).toBe(200);
    const body = tokenResponseSchema.parse(await response.json());
    expect(body.token.length).toBeGreaterThan(5);
  });

  test('invalid credentials do not return a token', { tag: '@regression' }, async ({ api }) => {
    const response = await api.createToken(env.bookerUsername, 'wrong-password');

    const body = badCredentialsSchema.parse(await response.json());
    expect(body.reason).toBe('Bad credentials');
    expect(body).not.toHaveProperty('token');
  });

  test('unknown user does not return a token', { tag: '@regression' }, async ({ api }) => {
    const response = await api.createToken('nobody', 'nothing');

    expect(await response.json()).not.toHaveProperty('token');
  });
});
