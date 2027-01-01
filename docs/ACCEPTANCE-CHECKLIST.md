# Acceptance checklist

## Product and design
- [ ] Complete route inventory and all relevant loading/empty/error/success/disabled states.
- [ ] Visual QA at 375, 390, 393, 402, 768, 1024 and 1440px.
- [ ] Reader shell is editorial and distinct from the compact admin shell.
- [ ] No real production sales/reader metrics are fabricated.
- [ ] Forms are keyboard accessible and announce validation errors.

## Identity/security
- [ ] Public registration always creates READER.
- [ ] Admin pages/APIs reject READER server-side.
- [ ] Sessions are HttpOnly, Secure in production, SameSite=Lax, expiring and revocable.
- [ ] Password reset and email verification tokens are one-use and stored hashed.
- [ ] Login/register/recovery rate limits work across instances.
- [ ] Secrets are absent from client bundles, logs and API DTOs.

## Publishing/media
- [ ] Draft/archived books are not visible in public endpoints.
- [ ] Paid PDF/EPUB upload is authenticated raw; cover image may be public.
- [ ] Preview file is separate and contains only content approved for public preview.
- [ ] Non-entitled users cannot obtain or reuse a paid download URL.
- [ ] Signed URLs expire and API responses are no-store.
- [ ] Archive is safe for order, entitlement, review and reading history references.

## Commerce
- [ ] Server ignores any client-supplied amount or currency.
- [ ] Discount eligibility and usage limits checked in a transaction.
- [ ] Payment verification matches transaction ref, status, amount and currency.
- [ ] Webhook signature mismatch is rejected.
- [ ] Duplicate and concurrent webhook/verify requests create a single payment/entitlement.
- [ ] Pending/failed/reversed/refunded states do not grant new access.
- [ ] Payment failure does not lose pending order traceability.

## Reader and admin functionality
- [ ] Reader can register, verify, login, logout and recover password.
- [ ] Reader can search, browse, purchase, access library, read, save progress and bookmark.
- [ ] Author can create/edit/publish/archive books, manage collections and order membership.
- [ ] Admin order/customer/review/discount/quote/announcement/settings/audit functions are complete.
- [ ] Analytics are derived from real verified records and currency is explicit.

## Operations
- [ ] Production env/secrets configured and rotated.
- [ ] Database migration and rollback plan reviewed.
- [ ] Backups and restore drill completed.
- [ ] Health checks, logs, alerts and error tracking enabled.
- [ ] Flutterwave live mode enabled only after test mode and owner sign-off.
