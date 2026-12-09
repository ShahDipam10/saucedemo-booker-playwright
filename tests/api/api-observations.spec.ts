import { test, expect } from '../../src/fixtures/api.fixtures';
import { buildBooking } from '../../src/data/bookingFactory';
import { env } from '../../src/config/env';

/**
 * CHARACTERIZATION tests: they pin down the API's CURRENT behaviour where it is unusual,
 * so any change (including a fix) is noticed. They are NOT claims that the behaviour is
 * correct. Each is annotated with how it was classified - see docs/API-OBSERVATIONS.md.
 *
 *  - "documented":   the API docs promise it. Odd, but not a defect.
 *  - "unexpected":   undocumented and contrary to common HTTP/REST practice -> worth reporting.
 */
const observe = (kind: 'documented' | 'unexpected', description: string): void => {
  test.info().annotations.push({ type: `observation:${kind}`, description });
};

test.describe('API observations', { tag: '@observation' }, () => {
  test('documented: DELETE success is 201 Created, not 200/204', async ({ api, booking }) => {
    observe('documented', 'API docs state DELETE returns 201 Created.');

    expect((await api.deleteBooking(booking.id)).status()).toBe(201);
  });

  test('documented: POST /booking returns 200 (not 201) on creation', async ({
    api,
    trackForCleanup,
  }) => {
    observe('documented', 'API docs show "HTTP/1.1 200 OK" for CreateBooking.');

    const response = await api.createBooking(buildBooking());
    trackForCleanup((await response.json()).bookingid);

    expect(response.status()).toBe(200);
  });

  test('unexpected: failed login still answers HTTP 200', async ({ api }) => {
    observe(
      'unexpected',
      'Bad credentials -> 200 {"reason":"Bad credentials"}; 401 would be conventional.',
    );

    const response = await api.createToken(env.bookerUsername, 'wrong-password');

    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual({ reason: 'Bad credentials' });
  });

  test('unexpected: missing required field is a 500 server error, not a 400', async ({ api }) => {
    observe('unexpected', 'Client input error surfaces as 500 Internal Server Error.');
    const { lastname: _omit, ...withoutLastName } = buildBooking();

    const response = await api.createBooking(withoutLastName);

    expect(response.status()).toBe(500);
  });

  test('unexpected: validation is inconsistent - the same missing field is 400 on PUT but 500 on POST', async ({
    api,
    booking,
  }) => {
    observe('unexpected', 'PUT with missing fields -> 400, POST with missing fields -> 500.');

    const response = await api.updateBooking(booking.id, { firstname: 'OnlyFirstName' });

    expect(response.status()).toBe(400);
  });

  test('unexpected: malformed JSON is a clean 400 (so the 500 above is not a parser limitation)', async ({
    api,
  }) => {
    observe(
      'unexpected',
      'Control case: proves 400 handling exists, so 500 on missing fields is a gap.',
    );

    expect((await api.createBookingRaw('{ not json')).status()).toBe(400);
  });

  test('unexpected: non-numeric totalprice is accepted and silently stored as null', async ({
    api,
    trackForCleanup,
  }) => {
    observe('unexpected', 'totalprice:"abc" -> 200 and totalprice:null; data is silently lost.');

    const response = await api.createBooking({ ...buildBooking(), totalprice: 'abc' });
    const body = await response.json();
    trackForCleanup(body.bookingid);

    expect(response.status()).toBe(200);
    expect(body.booking.totalprice).toBeNull();
  });

  test('unexpected: negative price is accepted', async ({ api, trackForCleanup }) => {
    observe('unexpected', 'totalprice:-5 is stored; no business validation.');

    const response = await api.createBooking(buildBooking({ totalprice: -5 }));
    const body = await response.json();
    trackForCleanup(body.bookingid);

    expect(response.status()).toBe(200);
    expect(body.booking.totalprice).toBe(-5);
  });

  test('unexpected: checkout earlier than checkin is accepted', async ({
    api,
    trackForCleanup,
  }) => {
    observe('unexpected', 'checkout 2027-01-10 before checkin 2027-01-20 is stored.');

    const response = await api.createBooking(
      buildBooking({ bookingdates: { checkin: '2027-01-20', checkout: '2027-01-10' } }),
    );
    const body = await response.json();
    trackForCleanup(body.bookingid);

    expect(response.status()).toBe(200);
  });

  test('unexpected: updating or deleting a missing booking is 405, not 404', async ({ api }) => {
    observe(
      'unexpected',
      '405 Method Not Allowed for a missing resource; GET correctly gives 404.',
    );
    const missing = 999_999_999;

    expect((await api.updateBooking(missing, buildBooking())).status()).toBe(405);
    expect((await api.patchBooking(missing, { firstname: 'x' })).status()).toBe(405);
    expect((await api.deleteBooking(missing)).status()).toBe(405);
  });
});
