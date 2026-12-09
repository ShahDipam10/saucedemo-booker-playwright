import { test as base, expect } from '@playwright/test';
import { BookingClient } from '../api/BookingClient';
import { createBookingResponseSchema, tokenResponseSchema, type Booking } from '../api/schemas';
import { env } from '../config/env';
import { buildBooking } from '../data/bookingFactory';

export interface CreatedBooking {
  id: number;
  data: Booking;
}

interface ApiFixtures {
  api: BookingClient;
  /** Call with any booking id the test creates, so it is deleted afterwards. */
  trackForCleanup: (id: number) => void;
  /** A booking created for this test only; deleted automatically afterwards. */
  booking: CreatedBooking;
}

interface ApiWorkerFixtures {
  authToken: string;
}

export const test = base.extend<ApiFixtures, ApiWorkerFixtures>({
  // One token per worker instead of one per test: fewer calls to a shared public API.
  authToken: [
    async ({ playwright }, use) => {
      const context = await playwright.request.newContext({ baseURL: env.bookerBaseUrl });
      const response = await context.post('/auth', {
        data: { username: env.bookerUsername, password: env.bookerPassword },
      });
      expect(response.status(), 'token request').toBe(200);
      const { token } = tokenResponseSchema.parse(await response.json());
      await use(token);
      await context.dispose();
    },
    { scope: 'worker' },
  ],

  api: async ({ request, authToken }, use) => {
    await use(new BookingClient(request, authToken));
  },

  trackForCleanup: async ({ api }, use) => {
    const ids: number[] = [];
    await use((id) => ids.push(id));
    // Teardown runs even when the test fails, so we never leak records.
    for (const id of ids) {
      await api.deleteQuietly(id);
    }
  },

  booking: async ({ api, trackForCleanup }, use) => {
    const data = buildBooking();
    const response = await api.createBooking(data);
    expect(response.status(), 'fixture: create booking').toBe(200);
    const { bookingid } = createBookingResponseSchema.parse(await response.json());
    trackForCleanup(bookingid);
    await use({ id: bookingid, data });
  },
});

export { expect };
