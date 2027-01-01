# 08 — Deployment and operations runbook

## Accounts and services to create

1. Git repository for the source.
2. Neon PostgreSQL project and production database. Use a pooled runtime URL and direct migration URL.
3. Cloudinary product environment. Enable authenticated delivery for full PDF/EPUB assets and scope upload presets.
4. Flutterwave merchant profile. Start with test keys and configure the webhook URL `/api/webhooks/flutterwave` plus a strong secret hash. Switch to live credentials only after full QA.
5. SMTP provider and sender-domain authentication (SPF/DKIM/DMARC).
6. Upstash Redis REST database for distributed rate limiting.
7. Vercel project with production and preview environment scopes.
8. Domain and TLS (Vercel manages certificates after DNS is correct).

## Environment variables

Copy the exact keys from `.env.example`. Never prefix secrets with `NEXT_PUBLIC_`. Store separate development, preview and production values in Vercel. Rotate `SESSION_SECRET`, Flutterwave secret/hash, Cloudinary API secret, SMTP credentials and Redis token if ever disclosed.

## Deployment sequence

1. Review and merge source changes.
2. Run `npm ci`, `npm run typecheck`, `npm run test`, `npm run lint` and `npm run build` in CI.
3. Apply DB migration with `npm run db:deploy` from a controlled deployment step using `DIRECT_DATABASE_URL`.
4. Deploy Next.js to Vercel with Node runtime and required env vars.
5. Run health check `/api/health`; confirm DB connectivity and environment readiness without returning secret values.
6. Bootstrap the first admin using the one-off CLI from a secure environment; remove bootstrap values afterward.
7. Configure Flutterwave webhook and verify test event delivery.
8. Test a test-mode purchase end-to-end and confirm exactly one entitlement.
9. Verify Cloudinary paid assets are `authenticated` and cannot be accessed using an unsigned URL.
10. Enable live payment only after the acceptance checklist is signed off.

## Operations

- Monitor app exceptions, API latency, database connection saturation, provider errors, webhook retries, failed payments and email delivery.
- Alert on repeated admin login failures, payment mismatches, webhook signature failures and unusual file download volume.
- Back up database and practice restore to an isolated environment.
- Keep dependencies patched; review lockfile and run audit/SCA checks before release.
- Retain transaction/audit records according to applicable Nigerian legal and tax advice. Do not assume a default retention duration without professional review.
- Establish refund, chargeback, content takedown, privacy request and account deletion procedures before public launch.

## Rollback

- Revert application deployment to the last healthy build.
- Do not blindly roll back destructive database migrations. Use additive, backward-compatible schema migrations and documented corrective migrations.
- Disable new checkout initialization if payment verification is unhealthy; preserve pending order data and replay safely after recovery.
- Do not delete or revoke paid file assets as part of an application rollback.
