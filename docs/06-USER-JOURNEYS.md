# 06 — User journeys and screen map

## Reader: discover to purchase
1. Opens Discover; sees author-led introduction, featured collection/book only when configured, new releases and quote spotlight.
2. Searches or selects a category; filters and sorts paginated published books.
3. Opens a book detail page; reviews description, metadata, rating, sample preview and price.
4. Selects purchase; server creates a pending order from catalogue records and validates any discount.
5. Completes payment on Flutterwave; browser return shows pending/confirming until server verifies the transaction.
6. Server marks order paid and grants book entitlement; reader sees receipt and book in Library.
7. Opens reader; API checks entitlement before returning a time-limited URL to the authenticated file.
8. Progress/bookmarks synchronize to the reader account.

## Reader: return to reading
- Sign in -> Library -> Continue reading -> resume stored position -> progress session updates -> completed book can receive a review.
- Reader settings manage font/theme and notification preferences; preferences are validated and stored to account.

## Author: publish a book
1. Admin login is separate from reader sign-in.
2. Overview shows real order/revenue/reader counts and an honest no-data state.
3. Create book draft -> metadata -> cover -> full PDF/EPUB and separate preview upload -> categories/genres -> price -> preview/publication settings.
4. Preview reader-facing detail page.
5. Publish; invalid metadata or missing required asset blocks publication.
6. Edit or unpublish later; existing order/entitlement history remains intact.

## Author: curate a collection
1. Create name, slug, description and artwork.
2. Choose curated mode or simple category/genre rule.
3. Select eligible books with cover thumbnails; sort curated membership.
4. Preview reader collection page and homepage feature card.
5. Save draft or publish; display order is editable without changing book identity.

## Author: manage a sale
- Overview -> Orders -> inspect line-item snapshots and verified payment -> open transaction evidence -> issue refund in Flutterwave dashboard (refund API integration is a separate approval) -> record refund/revocation through controlled admin flow.

## Screen inventory / route mapping

| Area | Routes / components |
|---|---|
| Reader shell | `/`, `/search`, `/books/[slug]`, `/collections/[slug]`, `/quotes`, `/library` |
| Authentication | `/login`, `/register`, verification/recovery endpoints to configure with SMTP |
| Reader app | `/library`, reader route, bookmarks/progress/profile/preferences (implementation in progress) |
| Admin shell | `/admin`, `/admin/books`, `/admin/books/new`, `/admin/books/[id]`, `/admin/collections`, `/admin/collections/new`, `/admin/collections/[id]`, `/admin/orders`, `/admin/customers`, `/admin/analytics`, `/admin/quotes` |
| Cross-cutting states | Loading skeletons, empty catalogue/library/orders, validation errors, payment pending/failure/success, access denied, not found, offline/network errors |

## Empty-state principle

An empty production catalogue is presented as an editorial coming-soon state, not filled with fake titles. An empty admin metric is displayed as zero/no transactions. Demo data can be seeded only by an explicit local demo seed script and must carry a `DEMO` marker.
