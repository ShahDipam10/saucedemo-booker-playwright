import type { APIRequestContext, APIResponse } from '@playwright/test';
import { env } from '../config/env';
import type { Booking } from './schemas';

/** How a request authenticates. `default` uses the token the client was created with. */
export type Auth =
  { type: 'default' } | { type: 'none' } | { type: 'token'; token: string } | { type: 'basic' };

const BASIC_HEADER = `Basic ${Buffer.from(`${env.bookerUsername}:${env.bookerPassword}`).toString('base64')}`;

/**
 * Thin client over Restful-Booker. Every method returns the raw APIResponse so that
 * tests - especially negative ones - decide what to assert about status and body.
 * Only the transport details (URLs, headers, auth) live here.
 */
export class BookingClient {
  constructor(
    private readonly request: APIRequestContext,
    private readonly token?: string,
  ) {}

  private headers(auth: Auth): Record<string, string> {
    switch (auth.type) {
      case 'none':
        return {};
      case 'basic':
        return { Authorization: BASIC_HEADER };
      case 'token':
        return { Cookie: `token=${auth.token}` };
      case 'default':
        return this.token ? { Cookie: `token=${this.token}` } : {};
    }
  }

  ping(): Promise<APIResponse> {
    return this.request.get('/ping');
  }

  createToken(username: string, password: string): Promise<APIResponse> {
    return this.request.post('/auth', { data: { username, password } });
  }

  createBooking(data: unknown): Promise<APIResponse> {
    return this.request.post('/booking', { data });
  }

  /** Sends a raw string body, for malformed-JSON scenarios. */
  createBookingRaw(body: string): Promise<APIResponse> {
    return this.request.post('/booking', {
      data: body,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  getBooking(id: number | string): Promise<APIResponse> {
    return this.request.get(`/booking/${id}`);
  }

  listBookingIds(query: Record<string, string> = {}): Promise<APIResponse> {
    return this.request.get('/booking', { params: query });
  }

  updateBooking(id: number | string, data: unknown, auth: Auth = { type: 'default' }) {
    return this.request.put(`/booking/${id}`, { data, headers: this.headers(auth) });
  }

  patchBooking(id: number | string, data: unknown, auth: Auth = { type: 'default' }) {
    return this.request.patch(`/booking/${id}`, { data, headers: this.headers(auth) });
  }

  deleteBooking(id: number | string, auth: Auth = { type: 'default' }) {
    return this.request.delete(`/booking/${id}`, { headers: this.headers(auth) });
  }

  /** Best-effort cleanup that never throws (the record may already be gone). */
  async deleteQuietly(id: number): Promise<void> {
    try {
      await this.deleteBooking(id);
    } catch {
      // cleanup must not mask the real test result
    }
  }

  /** Convenience: ids of bookings matching a (unique) last name. */
  async findIdsByLastName(lastname: string): Promise<number[]> {
    const response = await this.listBookingIds({ lastname });
    const rows = (await response.json()) as Array<{ bookingid: number }>;
    return rows.map((row) => row.bookingid);
  }
}

export type { Booking };
