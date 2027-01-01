# The Author's Library — Premium Digital Publishing Platform

A mobile-first, single-author digital bookstore and online reading platform built on Next.js, React, TypeScript, PostgreSQL, Prisma, Cloudinary and Flutterwave.

> **Delivery status:** This ZIP contains a substantial implementation of the architecture and core reader, author, commerce, media and reading workflows. It is a source-code handoff, not a claim of production certification. Dependencies, live integrations, migrations, full automated tests and deployment still require the owner environment and credentials.

## Requirements

- Node.js 22.12 or later
- npm 10 or later
- PostgreSQL 15+ (Neon is the intended managed provider)
- Cloudinary account
- Flutterwave merchant account
- SMTP provider for verification/reset emails
- Upstash Redis for distributed production rate limiting

## Quick start

1. Copy `.env.example` to `.env` and configure at least `DATABASE_URL`, `DIRECT_DATABASE_URL`, `SESSION_SECRET` and the author/site values.
2. Install dependencies with `npm install`.
3. Generate Prisma Client with `npm run db:generate`.
4. Create the first migration against a development database: `npm run db:migrate -- --name init`. Review the generated SQL before applying it to production.
5. Set `BOOTSTRAP_ADMIN_EMAIL` and a strong `BOOTSTRAP_ADMIN_PASSWORD`, then run `npm run admin:create`. Remove the bootstrap variables afterwards.
6. Run `npm run dev`.

For production, configure all environment values in the hosting provider's encrypted secret store, apply reviewed migrations with `npm run db:deploy`, run `npm run typecheck`, `npm run lint`, `npm test` and `npm run build`, then deploy. Follow `docs/08-DEPLOYMENT-RUNBOOK.md`.

## Main reader routes

- `/` — discovery homepage
- `/search` — catalogue search
- `/books/[slug]` — book detail and preview/purchase access
- `/collections` and `/collections/[slug]` — curated/automatic collections
- `/bundles` and `/bundles/[slug]` — book bundles
- `/quotes` — author quotes
- `/announcements` — reader announcements
- `/library` — authenticated personal library
- `/wishlist` — saved books
- `/notifications` — account notifications
- `/read/[bookId]` — authenticated PDF/EPUB reading interface
- `/preview/[bookId]` — reader-style sample preview using a separate preview asset
- `/profile` and `/profile/settings` — reader profile and preferences
- `/login`, `/register`, `/forgot-password`, `/reset-password` — account access

## Author / admin routes

- `/admin-login` — separate admin sign-in
- `/admin` — overview
- `/admin/analytics` — performance overview
- `/admin/books` — book management and editor
- `/admin/collections` — collection management
- `/admin/bundles` — bundle management, pricing and custom artwork
- `/admin/orders` — orders and payment status
- `/admin/customers` — reader list
- `/admin/reviews` — review moderation
- `/admin/discounts` — discount codes
- `/admin/quotes` — quote publishing
- `/admin/announcements` — reader announcements
- `/admin/activity` — audit log
- `/admin/settings` — service readiness information

Admin APIs and pages enforce server-side role checks. Public registration always creates a `READER`; create the first administrator using the private CLI command.

## Core security decisions

- Sessions use opaque random tokens; only SHA-256 token digests are stored in PostgreSQL.
- Passwords are bcrypt-hashed. Email verification and password reset tokens are stored as digests and expire.
- Sensitive admin and paid-content routes re-check the session, role and entitlement server-side.
- Order amounts and discounts are calculated from database catalogue data, never trusted from the browser.
- Flutterwave webhook signatures are checked and transactions are re-verified before fulfilment. Browser redirects alone never grant access.
- Paid PDFs/EPUBs are intended to be uploaded as Cloudinary `authenticated` raw assets. The app returns only short-lived signed file URLs after an entitlement check.
- Production authentication rate limiting fails closed unless Upstash Redis is configured.
- Administrative and commerce actions generate audit records where implemented.

## Project structure

```text
src/
  app/                 Next.js reader, admin, auth and API routes
  components/          Reusable reader, admin, auth and shared UI
  lib/
    auth/              Session, password and email token services
    db/                Prisma client adapter
    media/             Cloudinary integration
    payments/          Flutterwave integration
    security/          Origin, rate-limit, crypto and API error helpers
    services/           Catalogue, checkout and audit business logic
    validation/        Zod schemas
prisma/                Relational data model and seed
scripts/               Private admin bootstrap CLI
docs/                  Architecture, policies, workflows, security and deployment
 tests/                Targeted core unit tests
```

## Important deployment notes

- The site name and author label are placeholders. Update environment values and platform copy before launch.
- Privacy and terms routes contain starter language, not legal advice or final legal documents. Obtain legal review and publish the correct operator identity, jurisdiction, refund/cancellation policy, retention schedule and support contacts.
- No real books, reader accounts, customers, revenue figures or transactions are fabricated or included.
- No database migration, real payment, provider webhook, email delivery, upload or production deployment has been executed as part of this ZIP handoff.
- Do not commit `.env`, credentials, reader records, uploaded manuscripts or payment payloads.
- Never change the paid manuscript asset's Cloudinary delivery type from `authenticated` to public `upload`.

See `docs/STAGE-TRACKER.md` for the implemented scope and the exact outstanding release gates.
