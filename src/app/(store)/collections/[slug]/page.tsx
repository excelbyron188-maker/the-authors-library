import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getPublishedCollection } from "@/lib/services/catalogue";
import { BookCard } from "@/components/store/book-card";
import { EmptyState } from "@/components/shared/empty-state";

export default async function CollectionDetailsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const collection = await getPublishedCollection(slug);
  if (!collection) notFound();
  return <>
    <section className="page-hero"><div className="container"><div className="breadcrumbs"><Link href="/collections"><ArrowLeft size={13} /> Collections</Link><span>·</span> Curated reading</div><div className="section-kicker">A collection of ideas</div><h1 className="page-title">{collection.name}</h1><p className="page-copy">{collection.description}</p><div className="pill-row"><span className="pill">{collection.books.length} books</span><span className="pill">Curated by the author</span></div></div></section>
    <section className="section"><div className="container">{collection.books.length ? <div className="book-grid">{collection.books.map((book) => <BookCard key={book.id} book={book} />)}</div> : <EmptyState title="This collection is being refreshed" description="There are no published books in this collection yet." actionHref="/search" actionLabel="Explore all books" />}</div></section>
  </>;
}
