# 04 — API contract (initial release)

All endpoints return JSON `{ data }` on success and `{ error: { code, message } }` on failure. Inputs are validated with Zod. Authenticated responses use `Cache-Control: private, no-store`. IDs are opaque. Pagination uses `page` and `pageSize` with a hard maximum (50).

## Identity

| Method/path | Access | Purpose |
|---|---|---|
| POST `/api/auth/register` | Public + rate limit | Create a READER account; issue email verification token and send email. |
| POST `/api/auth/login` | Public + rate limit | Verify password; create opaque DB-backed session. |
| POST `/api/auth/logout` | Session | Revoke current session and clear cookie. |
| GET `/api/auth/me` | Session | Return minimal reader/admin DTO. |

Email verify/reset request and completion endpoints are specified in the architecture; connect mail delivery before production release.

## Public catalogue

| Method/path | Access | Purpose |
|---|---|---|
| GET `/api/books?q=&category=&genre=&sort=&page=` | Public | Published book list only. |
| GET `/api/books/:slug` | Public | Published book details, preview metadata, review summary; no private provider IDs. |

## Reader

| Method/path | Access | Purpose |
|---|---|---|
| GET `/api/reader/library` | Reader | Own purchased library. |
| POST `/api/reader/progress` | Reader + entitlement | Save bounded reading progress/activity. |
| GET `/api/reader/books/:bookId/file?kind=full|preview` | Reader/preview policy | Issue short-lived authenticated Cloudinary URL only after checks. |
| POST `/api/checkout` | Reader | Create pending order and Flutterwave payment session from server catalogue prices. |
| POST `/api/payments/verify` | Reader | Server-side verify transaction for the signed-in reader's own order. |

## Admin

| Method/path | Access | Purpose |
|---|---|---|
| GET/POST `/api/admin/books` | Admin | List and create book drafts. |
| PATCH/DELETE `/api/admin/books/:id` | Admin | Update or archive a book. |
| GET/POST `/api/admin/collections` | Admin | List/create collections. |
| PATCH/DELETE `/api/admin/collections/:id` | Admin | Update/archive collection, including ordered membership. |
| POST `/api/admin/uploads/sign` | Admin | Issue a narrowly-scoped Cloudinary direct-upload signature. |
| POST `/api/admin/uploads/complete` | Admin | Verify uploaded Cloudinary resource metadata and create BookFile record. |

Additional CRUD screens are staged in the UI and their domain/API expansion is tracked in `STAGE-TRACKER.md`. A screen without a wired server workflow must not be represented as production-complete.

## Webhooks

| Method/path | Access | Purpose |
|---|---|---|
| POST `/api/webhooks/flutterwave` | Provider signature | Verify `verif-hash`, fetch transaction from Flutterwave, validate reference/currency/amount, deduplicate and fulfil in one DB transaction. |

## Status and errors

- `400` invalid input; `401` no valid session; `403` insufficient role/entitlement; `404` not found or concealed private resource; `409` state conflict; `429` rate limited; `502/503` provider/transient dependency failure.
- Do not leak whether another user's email exists during password reset.
- Never include raw secret keys, password hashes, session tokens, private Cloudinary IDs or provider auth headers in response bodies.
