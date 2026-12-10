# Restful-Booker: unexpected behaviour, with evidence

Method: each behaviour was first probed with `curl` against https://restful-booker.herokuapp.com (2026-12-09), compared
with the official API documentation (`/apidoc/api_data.js`, the data behind the docs page), and then pinned by automated tests:
unexpected behaviour in `tests/api/api-observations.spec.ts`, documented codes in the CRUD and health tests. All records created while probing
were deleted afterwards.

The brief says _"do not assume every unusual response is a defect"_, so each item is classified:

- **Documented** - the API docs promise it. Unusual, but correct per the contract. Not a defect.
- **Unexpected** - undocumented and contrary to common HTTP/REST practice. Worth reporting.

## Documented (NOT defects)

| Behaviour                                     | Evidence                                            |
| --------------------------------------------- | --------------------------------------------------- |
| `DELETE /booking/:id` returns **201 Created** | Docs: DeleteBooking response `HTTP/1.1 201 Created` |
| `GET /ping` returns **201 Created**           | Docs: HealthCheck response `HTTP/1.1 201 Created`   |
| `POST /booking` returns **200**, not 201      | Docs: CreateBooking response `HTTP/1.1 200 OK`      |
| Auth by `Cookie: token=...` **or** HTTP Basic | Docs list both for PUT/PATCH/DELETE; both verified  |

## Unexpected (reported)

| #   | Request                                                    | Actual                                  | Expected / why it matters                                                                               | Suggested severity |
| --- | ---------------------------------------------------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------- | ------------------ |
| A1  | `POST /booking` with a required field missing (`lastname`) | **500** `Internal Server Error`         | A client mistake should be **400**; 5xx pollutes error monitoring and tells clients "retry later"       | Medium             |
| A2  | `POST /booking` with `totalprice: "abc"`                   | **200**, stored as `"totalprice": null` | Reject (400). Silent data loss: the caller believes a price was saved                                   | High               |
| A3  | `PUT /booking/:id` with missing fields                     | **400** `Bad Request`                   | Correct - but inconsistent with A1: the same mistake gives 400 on PUT and 500 on POST                   | Low (consistency)  |
| A4  | `POST /auth` with wrong password                           | **200** `{"reason":"Bad credentials"}`  | Convention is **401**. Clients checking only the status code will treat a failed login as success       | Medium             |
| A5  | `PUT`/`PATCH`/`DELETE` on a non-existent id (valid token)  | **405** `Method Not Allowed`            | Should be **404**. `GET` on the same missing id correctly returns 404, so the method is not the problem | Low                |
| A6  | `POST /booking` with `totalprice: -5`                      | **200**, stored                         | No business validation on price                                                                         | Low                |
| A7  | `POST /booking` with `checkout` earlier than `checkin`     | **200**, stored                         | Nonsensical stay should be rejected                                                                     | Low                |

Control case: malformed JSON (`{ not json`) returns a clean **400**, which shows the 500 in A1 is a
missing-field validation gap and not a limitation of the parser.

## Observed and judged acceptable

- Missing/invalid token on PUT/PATCH/DELETE returns **403** (401 is arguably more precise; 403 is defensible and consistent).
- `PATCH` with an unknown field (`{"foo":"bar"}`) is ignored, returns 200 and does not alter the booking.
- `GET /booking/abc` returns 404.
- `Accept` header is not required for GET/PUT in practice, although the docs mark it as required.

## Caveats

- Restful-Booker is a shared public system that resets itself periodically; booking ids jump quickly (other users
  are creating records at the same time). Tests therefore use unique last names and clean up after themselves.
- Observations describe behaviour on the date above and may change if the maintainers change the service.
