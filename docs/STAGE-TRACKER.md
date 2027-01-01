# Stage tracker and delivery evidence

**Delivery status:** substantial application source and the core reader/author workflows have been implemented. This package is not certified production-ready: dependencies have not been installed in this execution environment, so a Next.js production build, generated Prisma Client, database migration, browser test suite and provider-backed integration tests have not been run.

Status meanings: **Designed** = documented; **Implemented** = source code exists; **Locally verified** = a check was executed successfully in this environment; **Externally blocked** = requires installed dependencies, owner credentials, a live database/provider or deployment access; **Not complete** = required work remains.

| Stage | Status | Evidence / remaining work |
|---|---|---|
| 1. Requirements and architecture | Implemented (documentation) | Product requirements, modular architecture, normalized data model, API contract, security threat model and user journeys in `docs/01`–`06`. Owner must confirm brand, author details, legal jurisdiction, pricing, tax and refund policy. |
| 2. Brand/design system | Implemented (foundation) | `docs/07-DESIGN-SYSTEM.md`, tokenized CSS, responsive component styling, app icon and manifest. Final logo, author photography, book artwork and brand copy are owner inputs. |
| 3. Reader UI/UX | Implemented (core journeys) | Discover/search, book details, collections, bundles, quotes, announcements, wishlist, notifications, library, profile/settings, checkout return, auth and reading screens. Remaining polish, design review and full screen/state parity need human visual QA. |
| 4. Admin UI/UX | Implemented (core journeys) | Responsive admin shell; overview, analytics, book/collection/bundle editors, orders, readers, reviews, discounts, quotes, announcements, activity and configuration views. Reader suspension, order-detail actions, richer reporting filters and some settings mutations remain incomplete. |
| 5. Project foundation | Implemented; build externally blocked | Next.js/React/TypeScript/Tailwind/Prisma configuration, scripts, environment template and modular source layout. Install dependencies and validate the pinned package versions in CI before relying on a deployment build. |
| 6. Reader application | Implemented (core) | Registration/login/email verification/password reset, catalogue, wishlist, library, notifications, purchase history/profile settings, reviews, PDF/EPUB reader foundation and reading progress/bookmarks APIs. Saved quotes, achievement presentation, fuller reading history/statistics and offline/PWA service-worker functionality remain incomplete. |
| 7. Admin dashboard | Implemented (core) | Server-protected dashboard and core CRUD for books, collections, bundles, quotes, reviews, discounts and announcements; orders/readers/analytics/activity/settings views. Some management breadth is view-only and scheduled announcement delivery is not implemented. |
| 8. Backend/database | Implemented (schema + core APIs); migration blocked | Extensive Prisma schema, DB-backed sessions, RBAC, validation, audit events, catalogue, library, progress, review, wishlist, notification and admin APIs. Generate the first migration against the owner's PostgreSQL/Neon environment and review the generated SQL before applying it. |
| 9. Media/file management | Implemented (core integration); provider test blocked | Signed Cloudinary direct upload, upload-intent ownership/expiry checks, format/size verification, authenticated manuscript storage and entitlement-gated short-lived download URLs. Must test actual account settings and unauthorized download behaviour. |
| 10. Flutterwave payments | Implemented (core integration); provider test blocked | Server-side amount calculation, checkout initialization, transaction verification, webhook hash validation, provider re-query, idempotency and transactional entitlement fulfilment. Flutterwave sandbox/live tests, refund/reversal reconciliation and real webhook configuration remain outstanding. |
| 11. Reading engine | Implemented (reader foundation); QA incomplete | EPUB navigation, themes, font sizing, a dedicated sample-preview reader, progress heartbeat, bookmarks and PDF viewing are present. Active progress requires a live session and interaction; PDF page-level progress depends on browser/PDF viewer behaviour and is not claimed as fully implemented. Cross-device sync, download policy and device/browser QA remain. |
| 12. Additional features | Implemented (selected core features) | Curated/automatic collections, bundles, reviews/moderation, discounts, quotes, announcements, in-app notifications and analytics foundations. Social quote-card refinements, saved-quote management, scheduled jobs, richer targeting, and complete achievement workflows remain. |
| 13. Testing and quality assurance | Not complete; limited source checks only | A small Node test suite covers slug/token/origin helper behaviour. Syntax parsing can be run without dependencies. Full typecheck, lint, schema validation, Next build, browser/E2E, accessibility, performance, security and payment tests require dependency installation and test infrastructure. |
| 14. Deployment and operations | Prepared, not deployed | Deployment runbook and environment template exist. No hosting, domain, TLS, monitoring, backups, database migration or production deployment was executed. |

## Verification performed in this package session

- Reviewed source tree and package/environment manifests.
- Added rate limits to password-reset, email-verification, registration, login and recovery endpoints.
- Added targeted unit tests for URL slugging, clamping, token generation/digests, constant-time comparison and same-origin validation.
- No production service was provisioned or contacted. No real payment, email, media upload, database migration or deploy has been performed.

## Required release gates

- [ ] Install dependencies and run `npm run typecheck`, `npm run lint`, `npm test` and `npm run build`; resolve all failures.
- [ ] Validate Prisma schema, generate a reviewed initial migration, apply it to Neon and test backup/restore.
- [ ] Supply author name, bio, support details, logo, cover artwork and final brand copy.
- [ ] Replace starter privacy/terms copy with legally reviewed policies and confirm jurisdiction, taxes, refund rights and consumer-law requirements.
- [ ] Create the author account using the private bootstrap CLI, then remove bootstrap credentials.
- [ ] Configure Cloudinary authenticated raw delivery and verify public users cannot fetch paid manuscripts without entitlement.
- [ ] Test Flutterwave sandbox checkout, signature handling, duplicate/replayed webhook, amount/currency mismatch, pending/failed/reversal and late-payment cases.
- [ ] Configure SMTP and test verification/reset expiry, delivery and abuse controls.
- [ ] Configure Upstash Redis and verify distributed rate limiting in production.
- [ ] Finish customer restrictions, order detail/operations, saved quotes, achievements and any outstanding author settings workflows.
- [ ] Run responsive visual QA, accessibility checks, browser E2E, dependency audit, penetration/security review and performance testing.
- [ ] Deploy to the chosen host, configure domain/TLS/secrets/monitoring/backups and test rollback and incident procedures.
