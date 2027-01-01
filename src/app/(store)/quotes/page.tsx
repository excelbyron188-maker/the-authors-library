import { prisma } from "@/lib/db/prisma";
import { Quote as QuoteIcon } from "lucide-react";
import { QuoteShareButton } from "@/components/shared/quote-share-button";
import { EmptyState } from "@/components/shared/empty-state";
import { getPageContent } from "@/lib/services/site-content";

export default async function QuotesPage() { const page = await getPageContent("quotes");
  const quotes = await prisma.quote.findMany({ where: { status: "PUBLISHED" }, orderBy: [{ isFeatured: "desc" }, { publishedAt: "desc" }], take: 60, select: { id: true, text: true, attribution: true } });
  return <>
    <section className="page-hero"><div className="container"><div className="breadcrumbs">Discover <span>·</span> Quotes</div><h1 className="page-title">{page.title || "Words to carry with you."}</h1><p className="page-copy">{page.subtitle || "Small reflections, lasting reminders and ideas worth sitting with."}</p></div></section>
    <section className="section"><div className="container">
      {quotes.length ? <div className="quotes-grid">{quotes.map((quote, index) => <article key={quote.id} className={`quote-tile ${index % 3 === 0 ? "quote-tile-dark" : ""}`}><div className="quote-tile-mark"><QuoteIcon size={20} /></div><p>{quote.text}</p><small>{quote.attribution ?? (process.env.NEXT_PUBLIC_AUTHOR_NAME ?? "The Author")}</small><QuoteShareButton quote={quote.text} /></article>)}</div> : <EmptyState title="A few words are on their way" description="Published quotes and reflections will appear here as the author adds them." actionHref="/search" actionLabel="Explore books" />}
    </div></section>
  </>;
}
