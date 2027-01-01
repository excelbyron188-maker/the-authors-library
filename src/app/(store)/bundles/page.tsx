import Link from "next/link";
import { prisma } from "@/lib/db/prisma";
import { formatMoney } from "@/lib/utils";
import { EmptyState } from "@/components/shared/empty-state";
import { BookOpen } from "lucide-react";
import { getPageContent } from "@/lib/services/site-content";

export default async function BundlesPage() { const page = await getPageContent("bundles");
  const bundles = await prisma.bundle.findMany({
    where: { status: "PUBLISHED", books: { some: { book: { status: "PUBLISHED" } } } },
    orderBy: { publishedAt: "desc" }, take: 40,
    select: { id: true, slug: true, name: true, description: true, price: true, currency: true, coverImageUrl: true,
      books: { where: { book: { status: "PUBLISHED" } }, orderBy: { sortOrder: "asc" }, select: { book: { select: { id: true, slug: true, title: true, authorName: true, coverImageUrl: true } } } },
    },
  });
  return <><section className="page-hero"><div className="container"><div className="breadcrumbs">Discover <span>·</span> Curated sets</div><h1 className="page-title">{page.title || "More ideas, together."}</h1><p className="page-copy">{page.subtitle || "Thoughtfully paired titles for a deeper reading journey."}</p></div></section><section className="section"><div className="container">{bundles.length ? <div className="bundle-store-grid">{bundles.map((bundle) => <Link className="bundle-store-card" href={`/bundles/${bundle.slug}`} key={bundle.id}><div className="bundle-store-art">{bundle.coverImageUrl ? <img className="bundle-store-custom-art" src={bundle.coverImageUrl} alt=""/> : <div className="bundle-cover-stack">{bundle.books.slice(0, 3).map((item) => item.book.coverImageUrl ? <img src={item.book.coverImageUrl} alt="" key={item.book.id}/> : <div key={item.book.id}>{item.book.title.slice(0, 1)}</div>)}</div>}</div><div className="bundle-store-info"><span className="eyebrow">THE AUTHOR'S COLLECTION</span><h2>{bundle.name}</h2><p>{bundle.description}</p><div className="bundle-store-foot"><span><BookOpen size={14}/> {bundle.books.length} books</span><strong>{formatMoney(bundle.price.toString(), bundle.currency)}</strong></div></div></Link>)}</div> : <EmptyState title="New bundles are on their way" description="The author will share curated book sets here when they are ready." actionHref="/search" actionLabel="Explore individual books"/>}</div></section></>;
}
