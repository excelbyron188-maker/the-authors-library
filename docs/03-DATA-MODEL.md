# 03 — Data model

The Prisma schema in `prisma/schema.prisma` is the executable source of truth. Money is `Decimal(12,2)` plus a three-letter currency code. All IDs are opaque UUID/CUID-style identifiers. Timestamps are UTC.

## Domain groups

| Domain | Models | Important rules |
|---|---|---|
| Identity | User, Session, VerificationToken, PasswordResetToken | Email and username unique; public sign-up hardcodes READER; sessions store token hashes only. |
| Publishing | Book, BookFile, Category, Genre, BookPreview | Slugs unique; public pages filter `PUBLISHED`; file IDs/provider paths are server-only. |
| Collections | Collection, CollectionBook | Unique collection/book pair; `sortOrder` defines reader order; automatic rules are a small JSON criteria object validated server-side. |
| Bundles | Bundle, BundleBook | Bundle contains at least one published book when published; price is server-owned. |
| Commerce | Order, OrderItem, Payment, BookEntitlement, DiscountCode, DiscountRedemption, WebhookEvent | Reference/idempotency keys unique; order item snapshots are immutable; entitlements are unique per user/book. |
| Reader | LibraryItem, ReadingProgress, ReadingSession, Bookmark, WishlistItem, ReadingStreak, Achievement, UserAchievement | User-scoped uniqueness and indexes; progress must be clamped and validated. |
| Community | Review, Quote, QuoteCollection, QuoteCollectionItem, SavedQuote | One review per user/book; only eligible purchasers may create a review. |
| Communication | Announcement, Notification | Published/scheduled state and user preference checks. |
| Admin/operations | AuditLog, SiteSettings, RateLimitBucket, UploadIntent | Audit metadata excludes secrets; settings are allowlisted; rate-limit keys are hashes. |

## Entity relationship overview

```text
User 1--* Session
User 1--* Order 1--* OrderItem *--0..1 Book / Bundle
Order 1--* Payment
User 1--* BookEntitlement *--1 Book
User 1--* LibraryItem *--1 Book
Book *--* Category; Book *--* Genre; Book 1--* BookFile; Book 1--* BookPreview
Collection 1--* CollectionBook *--1 Book
Bundle 1--* BundleBook *--1 Book
User 1--* ReadingProgress *--1 Book
User 1--* ReadingSession *--1 Book
User 1--* Bookmark *--1 Book
User 1--* WishlistItem *--1 Book
User 1--* Review *--1 Book
QuoteCollection 1--* QuoteCollectionItem *--1 Quote
User 1--* SavedQuote *--1 Quote
```

## Deletion and lifecycle

- Books referenced by orders, entitlements, reviews or progress are archived/unpublished rather than physically deleted.
- Users with financial records are suspended/anonymised according to a reviewed retention policy, not cascaded away.
- Sessions and expired tokens can be deleted by a scheduled cleanup job.
- Webhook event records and audit trails follow the legal/financial retention schedule.
- Uploaded file deletion is a separate operation after confirming no current book or order entitlement needs the asset.

## Indexing

- Unique: `User.email`, `User.username`, `Session.tokenHash`, `Book.slug`, `Collection.slug`, `Bundle.slug`, `Order.reference`, `Payment.providerTransactionId` (nullable), `WebhookEvent.providerEventId`, entitlement user/book, library user/book, review user/book, wishlist user/book, bookmark user/book/key.
- Compound: published status/date; book category/genre joins; collection id/order; user/date for sessions and notifications; order status/createdAt; payment status/createdAt; audit entity/createdAt.
- Add full-text search indexes after measuring query plans; initial search uses parameterised Prisma filters and indexes.
