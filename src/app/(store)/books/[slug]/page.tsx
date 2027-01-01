import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, BookOpen, Check, Download, Eye, Star } from "lucide-react";
import { getPublishedBook } from "@/lib/services/catalogue";
import { getSessionUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { BookCover } from "@/components/store/book-card";
import { BuyBookButton } from "@/components/store/buy-book-button";
import { WishlistButton } from "@/components/store/wishlist-button";
import { ReviewForm } from "@/components/store/review-form";

export default async function BookDetailsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [book, user] = await Promise.all([getPublishedBook(slug), getSessionUser()]);
  if (!book) notFound();
  const [owned, saved] = user ? await Promise.all([
    user.role === "ADMIN" ? Promise.resolve(true) : prisma.bookEntitlement.findFirst({ where: { userId: user.id, bookId: book.id, revokedAt: null }, select: { id: true } }).then(Boolean),
    prisma.wishlistItem.findFirst({ where: { userId: user.id, bookId: book.id }, select: { id: true } }).then(Boolean),
  ]) : [false, false];
  const downloadableFiles = owned ? await prisma.bookFile.findMany({
    where: { bookId: book.id, kind: { in: ["FULL_PDF", "FULL_EPUB"] } },
    select: { kind: true },
  }) : [];
  const downloadFormat = downloadableFiles.some((file) => file.kind === "FULL_PDF")
    ? "pdf"
    : downloadableFiles.some((file) => file.kind === "FULL_EPUB") ? "epub" : null;
  return (
    <div className="container">
      <div className="breadcrumbs" style={{ paddingTop: 28 }}><Link href="/search"><ArrowLeft size={13} /> Back to the library</Link><span>·</span>{book.categories[0]?.name ?? "Book"}</div>
      <div className="book-detail-grid">
        <div>
          <div className="book-detail-cover"><BookCover book={{ id: book.id, title: book.title, authorName: book.authorName, coverImageUrl: book.coverImageUrl }} /></div>
          <div style={{ color: "var(--muted)", fontSize: 11, marginTop: 17, textAlign: "center" }}>A digital edition · Read on your devices</div>
        </div>
        <div>
          <div className="eyebrow">A book from {process.env.NEXT_PUBLIC_AUTHOR_NAME ?? "the author"}</div>
          <h1 className="book-detail-title">{book.title}</h1>
          {book.subtitle && <p className="book-detail-subtitle">{book.subtitle}</p>}
          <div style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--muted)", fontSize: 11 }}>
            {book.averageRating ? <><span style={{ color: "var(--gold)", display: "flex", gap: 2 }}><Star size={14} fill="currentColor" /><strong style={{ color: "var(--midnight)" }}>{book.averageRating.toFixed(1)}</strong></span><span>·</span></> : <span>Not yet rated</span>}
            <span>{book.reviewCount} reviews</span><span>·</span><span>By {book.authorName}</span>
          </div>
          <div className="pill-row">{book.categories.map((category) => <span className="pill" key={category.id}>{category.name}</span>)}{book.genres.map((genre) => <span className="pill" key={genre.id}>{genre.name}</span>)}</div>
          <div className="book-detail-price">{new Intl.NumberFormat("en-NG", { style: "currency", currency: book.currency }).format(Number(book.price))}</div>
          <p className="book-detail-description">{book.description}</p>
          <div className="hero-actions" style={{ marginTop: 25 }}>
            {owned ? <Link href={`/read/${book.id}`} className="button button-primary"><BookOpen size={16} /> Read your book</Link> : user ? <BuyBookButton bookId={book.id} /> : <Link href="/login" className="button button-primary">Sign in to purchase</Link>}
            {book.allowPreview && book.previewFormat && <Link href={`/preview/${book.id}`} className="button button-secondary"><Eye size={15} /> Read a preview</Link>}
            {owned && downloadFormat && <a href={`/api/reader/books/${book.id}/file?format=${downloadFormat}`} className="button button-secondary"><Download size={15} /> Download book</a>}
            {user && <WishlistButton bookId={book.id} initialSaved={saved} />}
          </div>
          {owned && <div className="alert alert-success" style={{ marginTop: 18, display: "flex", gap: 8, alignItems: "center" }}><Check size={15} /> This title is in your personal library.</div>}
          <div style={{ borderTop: "1px solid var(--line)", marginTop: 30, paddingTop: 22, display: "grid", gridTemplateColumns: "repeat(2,1fr)", gap: 14 }}>
            <div><div className="book-type">Format</div><strong style={{ fontSize: 12, color: "var(--midnight)" }}>PDF / EPUB where available</strong></div>
            <div><div className="book-type">Access</div><strong style={{ fontSize: 12, color: "var(--midnight)" }}>Your library, anytime</strong></div>
          </div>
        </div>
      </div>
      {(book.reviews.length > 0 || owned) && <section className="section" style={{ borderTop: "1px solid var(--line)" }}><div className="section-heading"><div><div className="section-kicker">Reader notes</div><h2 className="section-title">Thoughts from readers</h2></div></div>{book.reviews.length > 0 && <div className="review-list">{book.reviews.map((review) => <article className="review-card" key={review.id}><div className="review-stars">{"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}</div>{review.title && <strong>{review.title}</strong>}<p>{review.body}</p><small>{review.user.firstName} {review.user.lastName.slice(0, 1)}. · {new Date(review.createdAt).toLocaleDateString()}</small></article>)}</div>}{owned && user?.role !== "ADMIN" && <div style={{ marginTop: 30 }}><h3 className="section-title" style={{ fontSize: 22 }}>Share your perspective</h3><ReviewForm bookId={book.id}/></div>}</section>}
    </div>
  );
}
