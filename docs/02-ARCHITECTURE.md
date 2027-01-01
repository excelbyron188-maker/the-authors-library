# 02 — Solution architecture

## Architecture style

A modular monolith in a single Next.js App Router deployment. UI routes, API route handlers and server-side domain services live in one repository, but business domains are separated so a dedicated backend or worker can be extracted later without rewriting domain rules.

```text
Browser / PWA
  | HTTPS, same-origin cookies
  v
Next.js App Router (Vercel)
  |-- Reader UI + Admin UI
  |-- Route handlers (HTTP boundary, Zod validation)
  |-- Data Access Layer (session, role, ownership, entitlement checks)
  |-- Domain services
       |-- identity / sessions
       |-- catalogue / publishing / collections / bundles
       |-- checkout / discounts / orders / payments
       |-- library / reading / achievements
       |-- quotes / reviews / notifications
       |-- media / secure file delivery
       |-- analytics / audit
  |-- Prisma adapter (PostgreSQL driver)
  v
Neon PostgreSQL (pooled runtime; direct migration URL)

External providers:
  Flutterwave <---- verified server-to-server transaction API + signed webhook
  Cloudinary <---- signed uploads; authenticated raw files; short-lived signed downloads
  SMTP        <---- email verification and password reset
  Upstash     <---- distributed rate limiting in production
  Vercel      <---- hosting, TLS, environment secrets, deployment
```

## Module boundaries

- `src/lib/auth`: credential hashing, opaque sessions, email verification, reset tokens, role guards.
- `src/lib/security`: origin checks, rate limits, safe errors, input normalization, headers.
- `src/lib/db`: Prisma singleton / adapter.
- `src/lib/services/catalogue`: public catalogue DTOs and filtering.
- `src/lib/services/commerce`: server-side pricing, promotion validation, order state transitions.
- `src/lib/payments`: Flutterwave client and transaction verification.
- `src/lib/media`: Cloudinary configuration, signed upload and private file URL generation.
- `src/lib/services/reading`: entitlement checks, progress and meaningful session activity.
- Route handlers remain thin: parse -> authenticate/authorize -> call service -> return DTO.

## Request/data flow

### Public book page
1. Next.js server component parses validated slug.
2. Catalogue service fetches only published book DTO fields and published relations.
3. Full `BookFile` public IDs and provider secrets are never serialised to the browser.

### Checkout
1. Reader session is validated from the HttpOnly cookie against the database.
2. Server loads the referenced published books/bundle and computes current price.
3. Server validates discount and creates a pending order plus immutable order-item snapshots.
4. Server initializes Flutterwave with a unique `tx_ref`; no client amount is accepted.
5. Browser is redirected to Flutterwave; redirect result is informational only.
6. Webhook signature and provider transaction are verified. Browser verification calls the same verifier.
7. One database transaction records payment, marks order paid, creates book entitlements/library items and audit records. Unique constraints make replay safe.

### Secure file read/download
1. Session lookup validates active user.
2. Data-access layer verifies published book state and active entitlement (or preview file allowance).
3. Only then does Cloudinary's server SDK mint a short-lived URL for an authenticated raw asset.
4. The app redirects to that URL; the URL is time-bounded and never saved into public catalogue DTOs.

## Runtime and portability

- Node.js runtime is required for Prisma/pg and Cloudinary SDK routes; do not deploy database-dependent handlers to Edge Runtime.
- Runtime uses `DATABASE_URL` (Neon pooled endpoint); migration tooling uses `DIRECT_DATABASE_URL`.
- All provider SDKs are isolated behind interfaces in `lib`.
- Background fan-out, mail queues and scheduled publishing should move to a durable job runner when volume justifies it; initial release uses bounded work only.

## Caching strategy

- Public published catalogue and artwork may be cached/revalidated.
- User-specific, order, session, admin and paid-content responses are private/no-store.
- Do not cache any entitlement-dependent file response or signed download URL at the application/CDN layer.
- Revalidate public pages after book/collection publish and edit operations.

## Reliability strategy

- Order/payment transitions are explicit, audited and guarded by unique constraints.
- Webhook events are deduplicated with provider event/transaction identifiers.
- Payment verification is retried safely; webhook handler returns non-2xx on transient provider/database errors to allow provider retry.
- Email failures do not silently mark verification/reset completed; token records remain time-limited and retryable.
- Provider dependencies have bounded request timeouts.

## Extraction thresholds

Extract a worker service only when durable background jobs, large announcement fan-out, document conversion, or analytics workloads exceed Vercel request constraints. Extract a dedicated API only when independent scaling/team boundaries justify operational overhead.
