import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, BookOpen, Library, Sparkles } from "lucide-react";
import { getSessionUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { BookCover } from "@/components/store/book-card";
import { EmptyState } from "@/components/shared/empty-state";

export default async function LibraryPage() {
  const user = await getSessionUser();
  if (!user || !user.emailVerifiedAt) redirect("/login?next=%2Flibrary");
  const [items, streak] = await Promise.all([
    prisma.libraryItem.findMany({
      where: { userId: user.id, book: { entitlements: { some: { userId: user.id, revokedAt: null } } } },
      orderBy: [{ lastOpenedAt: "desc" }, { acquiredAt: "desc" }],
      include: { book: { select: { id: true, slug: true, title: true, authorName: true, coverImageUrl: true, price: true, currency: true } } },
    }),
    prisma.readingStreak.findUnique({ where: { userId: user.id }, select: { currentStreak: true, longestStreak: true, totalSecondsRead: true } }),
  ]);
  const progress = await prisma.readingProgress.findMany({ where: { userId: user.id }, select: { bookId: true, progressPercent: true, lastReadAt: true, completedAt: true } });
  const progressByBook = new Map(progress.map((entry) => [entry.bookId, entry]));
  const completed = items.filter((item) => (progressByBook.get(item.bookId)?.progressPercent ?? 0) >= 100).length;
  const continueReading = items.filter((item) => (progressByBook.get(item.bookId)?.progressPercent ?? 0) > 0 && (progressByBook.get(item.bookId)?.progressPercent ?? 0) < 100);
  return <>
    <section className="page-hero"><div className="container"><div className="breadcrumbs">Your space <span>·</span> My library</div><h1 className="page-title">Welcome back, {user.firstName}.</h1><p className="page-copy">Your books, your pace. Pick up where you left off or find a quiet moment for something new.</p></div></section>
    <section className="section"><div className="container">
      <div className="library-summary-grid">
        <div className="library-summary-card"><span className="library-summary-icon"><Library size={18} /></span><span className="library-summary-value">{items.length}</span><span className="library-summary-label">Books in your library</span></div>
        <div className="library-summary-card"><span className="library-summary-icon"><BookOpen size={18} /></span><span className="library-summary-value">{completed}</span><span className="library-summary-label">Books completed</span></div>
        <div className="library-summary-card"><span className="library-summary-icon"><Sparkles size={18} /></span><span className="library-summary-value">{streak?.currentStreak ?? 0}</span><span className="library-summary-label">Day reading streak</span></div>
      </div>
      {continueReading.length > 0 && <div style={{ marginTop: 40 }}><div className="section-heading"><div><div className="section-kicker">Your journey continues</div><h2 className="section-title">Pick up where you left off</h2></div></div><div className="continue-grid">{continueReading.map((item) => { const current = progressByBook.get(item.bookId)!; return <Link key={item.id} href={`/read/${item.bookId}`} className="continue-card"><div className="continue-cover"><BookCover book={item.book} /></div><div className="continue-info"><strong>{item.book.title}</strong><small>{item.book.authorName}</small><div className="progress-track"><span style={{ width: `${current.progressPercent}%` }} /></div><em>{Math.round(current.progressPercent)}% complete</em><span className="continue-action">Continue reading <ArrowRight size={13} /></span></div></Link>; })}</div></div>}
      <div style={{ marginTop: 42 }}><div className="section-heading"><div><div className="section-kicker">Your collection</div><h2 className="section-title">All your books</h2><p className="section-subtitle">Every purchase, together in one place.</p></div></div>
        {items.length ? <div className="library-book-grid">{items.map((item) => { const current = progressByBook.get(item.bookId); return <article className="library-book-card" key={item.id}><Link href={`/read/${item.bookId}`}><BookCover book={item.book} /><div className="library-book-meta"><strong>{item.book.title}</strong><small>{item.book.authorName}</small><span>{current?.progressPercent ? `${Math.round(current.progressPercent)}% read` : "Not started"}</span></div></Link><Link href={`/read/${item.bookId}`} className="library-open"><BookOpen size={15} /> Read</Link></article>; })}</div> : <EmptyState title="Your library is ready for its first book" description="When you purchase a title, it will live here so you can return to it whenever you like." actionHref="/search" actionLabel="Explore the bookstore" />}
      </div>
    </div></section>
  </>;
}
