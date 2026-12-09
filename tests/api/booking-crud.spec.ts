import { test, expect } from '../../src/fixtures/api.fixtures';
import {
  bookingIdsSchema,
  bookingSchema,
  createBookingResponseSchema,
} from '../../src/api/schemas';
import { buildBooking } from '../../src/data/bookingFactory';

test.describe('Booking CRUD', () => {
  test(
    'creates a booking and returns it with a generated id',
    { tag: ['@smoke', '@regression'] },
    async ({ api, trackForCleanup }) => {
      const payload = buildBooking();

      const response = await api.createBooking(payload);
      expect(response.status()).toBe(200);
      const body = createBookingResponseSchema.parse(await response.json());
      trackForCleanup(body.bookingid);

      expect(body.booking).toEqual(payload);
    },
  );

  test(
    'a created booking can be retrieved by id with identical data',
    { tag: ['@smoke', '@regression'] },
    async ({ api, booking }) => {
      const response = await api.getBooking(booking.id);

      expect(response.status()).toBe(200);
      expect(bookingSchema.parse(await response.json())).toEqual(booking.data);
    },
  );

  test(
    'a created booking can be found by its unique last name',
    { tag: '@regression' },
    async ({ api, booking }) => {
      const response = await api.listBookingIds({
        firstname: booking.data.firstname,
        lastname: booking.data.lastname,
      });

      expect(response.status()).toBe(200);
      expect(bookingIdsSchema.parse(await response.json())).toEqual([{ bookingid: booking.id }]);
    },
  );

  test(
    'PUT replaces every field of the booking',
    { tag: ['@smoke', '@regression'] },
    async ({ api, booking }) => {
      const replacement = buildBooking({
        firstname: 'Updated',
        totalprice: 999,
        depositpaid: false,
        bookingdates: { checkin: '2027-03-01', checkout: '2027-03-09' },
        additionalneeds: 'Late checkout',
      });

      const response = await api.updateBooking(booking.id, replacement);

      expect(response.status()).toBe(200);
      expect(bookingSchema.parse(await response.json())).toEqual(replacement);
      // Verify persistence with an independent read, not just the PUT echo.
      const reread = await api.getBooking(booking.id);
      expect(await reread.json()).toEqual(replacement);
    },
  );

  test(
    'PATCH changes only the supplied fields',
    { tag: ['@smoke', '@regression'] },
    async ({ api, booking }) => {
      const response = await api.patchBooking(booking.id, {
        firstname: 'Patched',
        additionalneeds: 'Airport pickup',
      });

      expect(response.status()).toBe(200);
      const expected = { ...booking.data, firstname: 'Patched', additionalneeds: 'Airport pickup' };
      expect(bookingSchema.parse(await response.json())).toEqual(expected);
      const reread = await api.getBooking(booking.id);
      expect(await reread.json()).toEqual(expected);
    },
  );

  test(
    'PATCH can update nested booking dates',
    { tag: '@regression' },
    async ({ api, booking }) => {
      const bookingdates = { checkin: '2027-05-01', checkout: '2027-05-04' };

      const response = await api.patchBooking(booking.id, { bookingdates });

      expect(response.status()).toBe(200);
      expect(bookingSchema.parse(await response.json()).bookingdates).toEqual(bookingdates);
    },
  );

  test(
    'PUT also works with HTTP Basic auth, the documented alternative to the token',
    { tag: '@regression' },
    async ({ api, booking }) => {
      const response = await api.updateBooking(
        booking.id,
        { ...booking.data, firstname: 'ViaBasic' },
        { type: 'basic' },
      );

      expect(response.status()).toBe(200);
      expect((await response.json()).firstname).toBe('ViaBasic');
    },
  );

  test(
    'DELETE removes the booking and it can no longer be retrieved',
    { tag: ['@smoke', '@regression'] },
    async ({ api, booking }) => {
      const response = await api.deleteBooking(booking.id);

      // Documented: successful DELETE returns 201 Created (unusual, but per the API docs).
      expect(response.status()).toBe(201);

      expect((await api.getBooking(booking.id)).status()).toBe(404);
      expect(await api.findIdsByLastName(booking.data.lastname)).toEqual([]);
    },
  );
});
