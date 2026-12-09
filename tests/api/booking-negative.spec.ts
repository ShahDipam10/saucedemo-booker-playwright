import { test, expect } from '../../src/fixtures/api.fixtures';
import { buildBooking } from '../../src/data/bookingFactory';

const MISSING_ID = 999_999_999;

/**
 * These tests assert INVARIANTS ("the request is rejected and nothing is changed"),
 * not the exact error code. The exact, sometimes surprising, codes are pinned separately
 * in api-observations.spec.ts so that a deliberate server fix does not break these tests.
 */
test.describe('Booking API - negative scenarios', () => {
  test.describe('authentication failures', () => {
    const AUTH_CASES = [
      { name: 'no credentials', auth: { type: 'none' } as const },
      { name: 'an invalid token', auth: { type: 'token', token: 'not-a-real-token' } as const },
    ];

    for (const { name, auth } of AUTH_CASES) {
      test(
        `PUT is forbidden with ${name} and leaves the booking unchanged`,
        { tag: '@regression' },
        async ({ api, booking }) => {
          const response = await api.updateBooking(
            booking.id,
            buildBooking({ firstname: 'Hacked' }),
            auth,
          );

          expect(response.status()).toBe(403);
          expect((await (await api.getBooking(booking.id)).json()).firstname).toBe(
            booking.data.firstname,
          );
        },
      );

      test(
        `PATCH is forbidden with ${name} and leaves the booking unchanged`,
        { tag: '@regression' },
        async ({ api, booking }) => {
          const response = await api.patchBooking(booking.id, { firstname: 'Hacked' }, auth);

          expect(response.status()).toBe(403);
          expect((await (await api.getBooking(booking.id)).json()).firstname).toBe(
            booking.data.firstname,
          );
        },
      );

      test(
        `DELETE is forbidden with ${name} and the booking still exists`,
        { tag: '@regression' },
        async ({ api, booking }) => {
          const response = await api.deleteBooking(booking.id, auth);

          expect(response.status()).toBe(403);
          expect((await api.getBooking(booking.id)).status()).toBe(200);
        },
      );
    }
  });

  test.describe('invalid create payloads', () => {
    // Each case is built from a valid booking with ONE thing broken.
    const INVALID_PAYLOADS: ReadonlyArray<{
      name: string;
      mutate: (b: Record<string, unknown>) => unknown;
    }> = [
      { name: 'missing firstname', mutate: ({ firstname: _f, ...rest }) => rest },
      { name: 'missing lastname', mutate: ({ lastname: _l, ...rest }) => rest },
      { name: 'missing bookingdates', mutate: ({ bookingdates: _d, ...rest }) => rest },
      { name: 'empty object', mutate: () => ({}) },
    ];

    for (const { name, mutate } of INVALID_PAYLOADS) {
      test(
        `rejects a booking with ${name}`,
        { tag: '@regression' },
        async ({ api, trackForCleanup }) => {
          const valid = buildBooking();
          const response = await api.createBooking(mutate({ ...valid }));

          // Invariant: not a success...
          expect(response.ok(), `expected rejection but got ${response.status()}`).toBe(false);
          // ...and nothing was stored under our unique name.
          const ids = await api.findIdsByLastName(valid.lastname);
          ids.forEach(trackForCleanup);
          expect(ids).toEqual([]);
        },
      );
    }

    test('rejects malformed JSON', { tag: '@regression' }, async ({ api }) => {
      const response = await api.createBookingRaw('{ this is not json');

      expect(response.ok()).toBe(false);
    });
  });

  test.describe('invalid update payloads', () => {
    test(
      'PUT with an incomplete payload is rejected and the booking is unchanged',
      { tag: '@regression' },
      async ({ api, booking }) => {
        const response = await api.updateBooking(booking.id, { firstname: 'OnlyFirstName' });

        expect(response.ok()).toBe(false);
        expect(await (await api.getBooking(booking.id)).json()).toEqual(booking.data);
      },
    );
  });

  test.describe('missing resources', () => {
    test('GET of a non-existent id is 404', { tag: ['@smoke', '@regression'] }, async ({ api }) => {
      expect((await api.getBooking(MISSING_ID)).status()).toBe(404);
    });

    test('GET of a non-numeric id is not found', { tag: '@regression' }, async ({ api }) => {
      expect((await api.getBooking('abc')).status()).toBe(404);
    });

    test(
      'PUT, PATCH and DELETE of a non-existent id are rejected',
      { tag: '@regression' },
      async ({ api }) => {
        expect((await api.updateBooking(MISSING_ID, buildBooking())).ok()).toBe(false);
        expect((await api.patchBooking(MISSING_ID, { firstname: 'x' })).ok()).toBe(false);
        expect((await api.deleteBooking(MISSING_ID)).ok()).toBe(false);
      },
    );

    test(
      'deleting the same booking twice fails the second time',
      { tag: '@regression' },
      async ({ api, booking }) => {
        expect((await api.deleteBooking(booking.id)).ok()).toBe(true);

        expect((await api.deleteBooking(booking.id)).ok()).toBe(false);
      },
    );
  });
});
