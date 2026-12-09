import { randomUUID } from 'node:crypto';
import type { Booking } from '../api/schemas';

/**
 * Restful-Booker is a SHARED public system, so every record this suite creates gets a
 * unique, recognisable last name. That keeps assertions isolated from other users' data
 * and lets searches find exactly "our" bookings.
 */
export function uniqueLastName(): string {
  return `QA-${randomUUID().slice(0, 8)}`;
}

export function buildBooking(overrides: Partial<Booking> = {}): Booking {
  return {
    firstname: 'Dipam',
    lastname: uniqueLastName(),
    totalprice: 250,
    depositpaid: true,
    bookingdates: { checkin: '2027-01-10', checkout: '2027-01-15' },
    additionalneeds: 'Breakfast',
    ...overrides,
  };
}
