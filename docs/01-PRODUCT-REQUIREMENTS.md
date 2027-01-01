# 01 — Product requirements and scope

## Product definition

A first-party digital publishing business owned by one author. The author is the only catalogue publisher and administrator. Readers discover, preview, buy, read and organise digital books. There are no seller storefronts, vendor onboarding, commissions or marketplace payouts.

## Product goals

1. Let a new reader discover a relevant title and understand the value before paying.
2. Make checkout and payment fulfilment reliable, traceable and resistant to duplicate events.
3. Give a purchaser dependable, authenticated access to their library and reading progress.
4. Let the author manage catalogue, collections, bundles, promotions, orders, reviews and communications without developer intervention for routine work.
5. Deliver a polished, editorial visual identity at 375–402px widths and on larger screens.
6. Keep infrastructure affordable and the application portable.

## Personas and permissions

### Reader
- Self-registers and controls their profile, preferences and sessions.
- Browses only published catalogue items and public previews.
- Purchases books/bundles using supported payment methods.
- Reads/downloads content only where the account has a valid entitlement.
- Manages own library, progress, bookmarks, wishlist, quotes, reviews and notifications.

### Author administrator
- Is provisioned out-of-band through the secure CLI bootstrap utility.
- Manages all publishing, commerce and communication records.
- Can suspend/reactivate reader accounts, moderate reviews and view operational analytics.
- Cannot reveal secret keys in the client UI. Payment configuration displays connection status and masked metadata only.

## Functional requirements

### Catalogue and discovery
- Published books have a unique slug, title, optional subtitle, description, price in minor currency units/decimal precision, currency, cover, category/genres, publication date and status.
- Search matches title, subtitle, description and category/genre labels. Search is paginated and never returns draft/archived books to readers.
- Book details show price, description, author, metadata, review summary, related titles, purchase state and preview availability.
- Collections support curated book membership with stable ordering and a simple automatic mode based on category/genre. Only published books may be displayed.
- Bundles group books under one fixed price; all included titles are entitled after successful purchase.

### Commerce
- The server derives prices from catalogue records; client-supplied amounts are ignored.
- An order snapshots item title, unit price, discount allocation and currency at order time.
- Discounts are checked for active dates, redemption limits, applicability, minimum amount and per-user use.
- Flutterwave transaction status, tx_ref, amount and currency are checked server-side.
- A successful payment fulfils entitlements once, even when webhook and browser verification race or a webhook is retried.
- A failed/pending payment never creates a reader entitlement.

### Reading and library
- PDF and EPUB formats are supported as distinct reading experiences.
- The server returns a short-lived Cloudinary download URL only after a session and entitlement check (or preview-file check).
- Progress is stored per reader/book; bookmarks use an opaque position payload and optional note.
- Reading sessions record bounded activity seconds; browser visibility and deliberate progress events inform activity. Opening the site alone is not a reading event.
- Streak calculation uses the reader's selected timezone and a minimum meaningful active-reading threshold; do not infer streaks from mere page views.
- Download rights are a product policy setting. The current initial policy allows an authenticated purchaser to request a time-limited URL; unrestricted public file URLs are prohibited.

### Quotes, reviews and communication
- Author-created quotes are public when published; readers can save their own favourites.
- Review eligibility is restricted to verified purchasers (or a future author-configured read threshold); one review per user/book is enforced.
- Author announcements support draft/published/scheduled state. Notification fan-out must be paginated/backgrounded for large audiences.
- Reader notification preferences are respected for non-essential messages.

### Administration
- Dashboard revenue and sales use only verified successful payments and are presented with an explicit currency and date range.
- Dashboard empty states show zero/no data, never fabricated production statistics.
- Book/collection/bundle workflows support draft, preview, publish, unpublish/archive, ordering and validation.
- Collections support custom artwork, descriptions, feature flag, display order, manual ordering and simple category/genre rules.
- Order, customer, review, discount, quote, announcement, settings and audit log views are searchable/filterable/paginated.
- Destructive actions use confirmation and prefer archive/soft-delete over irreversible deletion where financial or reading records reference an item.

## Non-functional requirements

- Mobile-first, WCAG 2.2 AA-minded component behaviour; keyboard navigation and visible focus.
- Server authorization at each sensitive data access boundary; client-only hiding is not security.
- P95 response budgets should be measured after launch; baseline target <500ms for common indexed reads excluding provider latency.
- Core listing endpoints are paginated; no unbounded catalogue or customer fetch.
- Database money fields use PostgreSQL Decimal and persist ISO currency codes.
- Error responses avoid internal stack traces and secret-bearing provider payloads.
- Backups, monitoring, alerting and restore drills are operational requirements before launch.

## Assumptions pending owner input

- Product currency defaults to NGN; configure additional currencies only after confirming Flutterwave settlement and tax requirements.
- One author/brand; no multi-author accounts.
- English is the initial language.
- No DRM claim is made. Signed delivery reduces casual URL leakage but cannot prevent screenshots, screen recording or determined copying after content reaches a reader device.
- The author will supply final name, biography, books, covers, pricing, categories, legal pages, support details, domain and brand assets.

## Out of scope for initial release

- Multi-vendor marketplace, royalties and author payouts.
- Native App Store/Play Store apps.
- Offline DRM-protected reading.
- Subscription billing, affiliate tracking and complex tax automation.
- AI recommendations or AI-generated editorial content.
