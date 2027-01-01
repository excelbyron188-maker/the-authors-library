import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { BookCard } from "@/components/store/book-card";
import { EmptyState } from "@/components/shared/empty-state";

export default async function WishlistPage() {
  const user = await getSessionUser();
  if (!user || !user.emailVerifiedAt) redirect("/login?next=%2Fwishlist");
  const items = await prisma.wishlistItem.findMany({ where: { userId: user.id, book: { status: "PUBLISHED" } }, orderBy: { createdAt: "desc" }, include: { book: { include: { categories: { include: { category: true } }, genres: { include: { genre: true } } } } } });
  return <><section className="page-hero"><div className="container"><div className="breadcrumbs">Your space <span>·</span> Saved books</div><h1 className="page-title">Your wishlist</h1><p className="page-copy">Books you would like to return to, all in one thoughtful place.</p></div></section><section className="section"><div className="container">{items.length ? <div className="book-grid">{items.map(({ book }) => <BookCard key={book.id} book={{ ...book, price: book.price.toString(), categories: book.categories.map((item) => item.category), genres: book.genres.map((item) => item.genre) }} />)}</div> : <EmptyState title="Nothing saved just yet" description="Save a title from its book page and it will appear here." actionHref="/search" actionLabel="Explore books"/>}</div></section></>;
}
