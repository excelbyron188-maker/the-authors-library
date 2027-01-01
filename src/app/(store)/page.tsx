import Link from "next/link";
import { ArrowRight, Feather, Leaf, Sparkles } from "lucide-react";
import { listPublishedBooks, listFeaturedCollections, getPublicCategories, getFeaturedQuote } from "@/lib/services/catalogue";
import { BookCard } from "@/components/store/book-card";
import { CollectionCard } from "@/components/store/collection-card";
import { SectionHeading } from "@/components/shared/section-heading";
import { EmptyState } from "@/components/shared/empty-state";\nimport { getPageContent } from "@/lib/services/site-content";

export const revalidate = 60;

export default async function HomePage() {\n  const page = await getPageContent("home");
  const [catalogue, collections, categories, quote] = await Promise.all([
    listPublishedBooks({ pageSize: 8, sort: "newest" }),
    listFeaturedCollections(),
    getPublicCategories(),
    getFeaturedQuote(),
  ]);
  const featured = catalogue.items.find((book) => book.isFeatured) ?? catalogue.items[0];
  return (
    <>
      <section className="hero-section">
        <div className="container hero-grid">
          <div>
            <span className="eyebrow">{page.eyebrow || "A thoughtful place to begin"}</span>
            <h1 className="hero-title">{page.title ? page.title.split("\\n").map((line, index) => <span key={index}>{index > 0 && <br />}<em>{line}</em></span>) : <>Read deeper.<br /><em>Live wider.</em></>}</h1>
            <p className="hero-copy">{page.subtitle || "Discover stories, wisdom and ideas chosen to stay with you long after the final page. A personal library for curious minds and thoughtful living."}</p>
            <div className="hero-actions">
              <Link href="/search" className="button button-primary">{page.primaryButton || "Explore the library"} <ArrowRight size={16} /></Link>
              <Link href="/collections" className="button button-secondary">{page.secondaryButton || "Browse collections"}</Link>
            </div>
          </div>
          <div className="hero-visual" aria-hidden="true">{page.heroImageUrl && <img src={page.heroImageUrl} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", borderRadius: 22, zIndex: 2 }} /> }
            <div className="hero-orbit" />
            <div className="hero-book-stack">
              <div className="book-art book-art-back"><div className="book-art-label">A considered collection</div><div className="book-art-title">The<br />Quiet<br />Craft</div><div className="book-art-author">Ideas for living</div></div>
              <div className="book-art"><div className="book-art-label">The author's library</div><div className="book-art-title">The Art<br />of Becoming</div><div className="book-art-author">Stories · Wisdom · Growth</div></div>
            </div>
            <div className="floating-note"><Sparkles size={13} style={{ display: "inline", marginRight: 5 }} /> A little room to grow<span>One good page at a time.</span></div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <SectionHeading kicker="Find your next read" title={page.introTitle || "Books worth returning to"} subtitle={page.introSubtitle || "Explore the latest titles and thoughtful reads from the author."} href="/search" linkLabel="Explore all books" />
          {catalogue.items.length ? <div className="book-grid">{catalogue.items.map((book) => <BookCard key={book.id} book={book} />)}</div> : <EmptyState title="A new library is taking shape" description="New titles will appear here as the author publishes them. Check back soon, or explore the reading categories." actionHref="/collections" actionLabel="Explore collections" />}
        </div>
      </section>

      <section className="section-compact" style={{ background: "#f0f4f1" }}>
        <div className="container">
          <SectionHeading kicker="Thoughtfully brought together" title={page.collectionsTitle || "Explore by collection"} subtitle={page.collectionsSubtitle || "Curated paths through ideas, stories and inspiration."} href="/collections" />
          {collections.length ? <div className="collection-grid">{collections.map((collection, index) => <CollectionCard key={collection.id} collection={collection} index={index} />)}</div> : <EmptyState title="Curated collections are coming" description="The author will bring related books together into themed collections here." actionHref="/search" actionLabel="Browse all books" />}
        </div>
      </section>

      {categories.length > 0 && <section className="section">
        <div className="container">
          <SectionHeading kicker="Follow your curiosity" title="A subject to explore" subtitle="Start with a theme, then follow the ideas wherever they lead." />
          <div className="category-grid">
            {categories.map((category, index) => {
              const icons = [Feather, Leaf, Sparkles];
              const Icon = icons[index % icons.length];
              return <Link key={category.id} href={`/search?category=${category.slug}`} className="category-tile"><span className="category-icon"><Icon size={20} /></span><strong>{category.name}</strong><span>Explore titles <ArrowRight size={13} /></span></Link>;
            })}
          </div>
        </div>
      </section>}

      {quote && <section className="section-compact">
        <div className="container">
          <div className="quote-panel">
            <div className="quote-mark">“</div>
            <p className="quote-text">{quote.text}</p>
            {quote.attribution && <div className="quote-attribution">{quote.attribution}</div>}
            <Link href="/quotes" className="text-link" style={{ color: "#e2eef1", marginTop: 21 }}>More thoughts to keep <ArrowRight size={14} /></Link>
          </div>
        </div>
      </section>}

      <section className="section">
        <div className="container bottom-invite">
          <div><div className="section-kicker">A library that travels with you</div><h2 className="section-title">{page.bottomTitle || <>Your next chapter<br />starts here.</>}</h2><p className="section-subtitle">{page.bottomSubtitle || "Build a personal collection, pick up where you left off and make room for ideas that matter."}</p></div>
          <Link href="/register" className="button button-primary">Create your free account <ArrowRight size={16} /></Link>
        </div>
      </section>
    </>
  );
}
