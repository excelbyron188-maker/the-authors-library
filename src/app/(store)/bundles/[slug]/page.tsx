import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BookOpen, CheckCircle2 } from "lucide-react";
import { prisma } from "@/lib/db/prisma";
import { formatMoney } from "@/lib/utils";
import { getSessionUser } from "@/lib/auth/session";
import { BookCard } from "@/components/store/book-card";
import { BuyBundleButton } from "@/components/store/buy-bundle-button";

export default async function BundleDetailsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [bundle, user] = await Promise.all([
    prisma.bundle.findFirst({ where: { slug, status: "PUBLISHED" }, include: { books: { where: { book: { status: "PUBLISHED" } }, orderBy: { sortOrder: "asc" }, include: { book: { include: { categories: { include: { category: true } }, genres: { include: { genre: true } } } } } } } }),
    getSessionUser(),
  ]);
  if (!bundle || !bundle.books.length) notFound();
  const bookIds = bundle.books.map((item) => item.bookId);
  const ownedCount = user ? await prisma.bookEntitlement.count({ where: { userId: user.id, bookId: { in: bookIds }, revokedAt: null } }) : 0;
  return <div className="container"><div className="breadcrumbs" style={{ paddingTop: 28 }}><Link href="/bundles"><ArrowLeft size={13}/> Back to bundles</Link><span>·</span>Bundle</div>
    <section className="bundle-detail-hero"><div className="bundle-detail-art">{bundle.coverImageUrl ? <img className="bundle-detail-custom-art" src={bundle.coverImageUrl} alt=""/> : <div className="bundle-cover-stack bundle-cover-stack-large">{bundle.books.slice(0, 4).map((item) => item.book.coverImageUrl ? <img src={item.book.coverImageUrl} alt="" key={item.book.id}/> : <div key={item.book.id}>{item.book.title.slice(0, 1)}</div>)}</div>}</div><div className="bundle-detail-copy"><span className="eyebrow">A CURATED READING SET</span><h1>{bundle.name}</h1><p>{bundle.description}</p><div className="bundle-detail-includes"><span><BookOpen size={15}/> {bundle.books.length} books included</span><span><CheckCircle2 size={15}/> Added individually to your library</span></div><div className="bundle-detail-price">{formatMoney(bundle.price.toString(), bundle.currency)}</div>{user?.emailVerifiedAt ? <BuyBundleButton bundleId={bundle.id}/> : <Link className="button button-primary" href="/login?next=%2Fbundles">Sign in to purchase</Link>}{ownedCount > 0 && <small className="form-hint">You already own {ownedCount} of the books in this set. Checkout will block partial duplicate purchases.</small>}</div></section>
    <section className="section"><div className="section-heading"><div><div className="section-kicker">INSIDE THE BUNDLE</div><h2 className="section-title">The books that bring it together.</h2></div></div><div className="book-grid">{bundle.books.map((item) => <BookCard key={item.bookId} book={{ ...item.book, price: item.book.price.toString(), categories: item.book.categories.map((x) => x.category), genres: item.book.genres.map((x) => x.genre) }}/>)}</div></section>
  </div>;
}
