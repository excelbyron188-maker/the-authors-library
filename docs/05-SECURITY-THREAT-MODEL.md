# 05 — Security and abuse-case model

## Assets to protect

Reader PII, password hashes, session tokens, admin privileges, paid PDFs/EPUBs, order/payment state, Flutterwave secrets, Cloudinary API secret, SMTP credentials, discount eligibility, customer purchase history and administrative audit history.

## Trust boundaries

1. Browser to application: untrusted input, cookies and query parameters.
2. Reader to admin: distinct server-side roles; public registration cannot assign ADMIN.
3. Application to PostgreSQL: parameterised Prisma queries; DB secrets server-only.
4. Application to Flutterwave: server-side authenticated API; all provider data is independently verified.
5. Application to Cloudinary: signed direct uploads with narrow parameters; authenticated delivery.
6. Webhook to application: public endpoint; accept only valid configured signature and verified transaction.

## Threats and controls

| Threat | Control |
|---|---|
| Role escalation | Server-side role lookup on every admin page/API; role omitted from public registration schema. |
| Session theft/replay | 256-bit random opaque session token; only SHA-256 digest stored; HttpOnly, Secure in production, SameSite=Lax cookie; expiry, revocation and rotation on login. |
| CSRF | Same-origin/Origin validation for mutation routes; SameSite cookie; no permissive credentialed CORS. |
| Credential stuffing | Distributed Upstash rate limits for login/register/reset; generic auth errors; password length and hashing. |
| SQL injection | Prisma parameterised queries; no user-built raw SQL; Zod validation. |
| Price tampering | Server reloads books/bundle/discount; immutable order-item snapshots; no client amount accepted. |
| Forged redirect/webhook | Verify `verif-hash`; independently request Flutterwave transaction verification; match tx_ref, amount, currency, order. |
| Duplicate payment events | Unique webhook event/transaction key; DB transaction; unique entitlement; guarded state transition. |
| Paid file leakage | Cloudinary `authenticated` raw asset type; never store public download URL; access check before time-limited signed URL; no app/CDN caching. |
| Malicious uploads | Admin-only signed uploads; enforce raw file extension/MIME/size; use `authenticated`; verify Cloudinary resource after upload; antivirus/scanning is a production enhancement. |
| XSS | React escaping; validate rich text as plain text/Markdown allowlist; never dangerously render unsanitised HTML. |
| Enumeration/privacy leak | Generic account recovery responses; ownership checks; DTOs; concealed 404 where appropriate. |
| Admin repudiation | Append-only audit records for privileged changes and payment fulfilment. |
| Rate-limit bypass | Upstash distributed store in production; production startup readiness fails without configuration. |
| Secret exposure | Environment-only secrets; `.env` ignored; no NEXT_PUBLIC secret; Vercel environment scopes. |

## Payment fulfilment invariants

A paid entitlement may be created only when all are true:
- An internal pending order exists for the exact `tx_ref`.
- The fetched provider transaction is successful.
- Currency matches the order currency.
- Verified amount is at least the expected total (exact-overpayment handling/refund policy must be confirmed before enabling overpayments).
- Provider transaction is not already associated with a different order.
- The order has not been cancelled/refunded/reversed.
- Fulfilment runs in one database transaction and is safe to retry.

## File security invariants

- Full assets are uploaded with `type=authenticated`, `resource_type=raw`.
- Preview assets are separate, curated preview-only files; never expose the full book as a preview.
- The API only generates a signed download URL after checking user status and entitlement.
- Signed URL expiry is short (initially five minutes), and URL responses are no-store.
- Signed URLs remain bearer credentials during their validity; users can still copy content after download. Product copy must not claim DRM.

## Production launch gates

- Rotate all secrets; use separate test/live Flutterwave credentials.
- Enable Cloudinary authenticated delivery and confirm direct unsigned/public uploads are disabled or scoped.
- Configure Upstash rate limit and SMTP delivery.
- Run dependency/SAST scan and external penetration test.
- Verify admin bootstrap command is not exposed as an API.
- Validate webhook retries, replays, wrong amount/currency/reference, pending transactions, refunds and provider outage.
- Test database backup restore and security incident response.
