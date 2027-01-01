import { listPublishedBooks, getPublicCategories } from "@/lib/services/catalogue";
import { BookCard } from "@/components/store/book-card";
import { EmptyState } from "@/components/shared/empty-state";
import { getPageContent } from "@/lib/services/site-content";

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string; category?: string; sort?: string }> }) {
  const params = await searchParams;
  const page = await getPageContent("books");
  const [result, categories] = await Promise.all([
    listPublishedBooks({ q: params.q, category: params.category, sort: params.sort, pageSize: 30 }),
    getPublicCategories(),
  ]);
  return (
    <>
      <section className="page-hero"><div className="container">
        <div className="breadcrumbs">Discover <span>·</span> Explore books</div>
        <h1 className="page-title">{page.title || "Find a good read."}</h1>
        <p className="page-copy">{page.subtitle || "Search ideas, stories and perspectives. Let curiosity choose the next page."}</p>
        <form action="/search" method="get" className="filter-bar">
          <div className="search-control"><input name="q" defaultValue={params.q} placeholder="Search titles, topics or ideas..." className="input" aria-label="Search books" /></div>
          <select name="category" defaultValue={params.category ?? ""} className="select" style={{ width: "auto", minWidth: 150 }} aria-label="Filter by category">
            <option value="">All categories</option>{categories.map((category) => <option value={category.slug} key={category.id}>{category.name}</option>)}
          </select>
          <select name="sort" defaultValue={params.sort ?? "newest"} className="select" style={{ width: "auto", minWidth: 145 }} aria-label="Sort books">
            <option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option>
          </select>
          <button className="button button-primary" type="submit">Search</button>
        </form>
      </div></section>
      <section className="section"><div className="container">
        <div className="section-heading"><div><div className="section-kicker">The catalogue</div><h2 className="section-title">{params.q ? `Results for “${params.q}”` : "Explore all books"}</h2><p className="section-subtitle">{result.total} {result.total === 1 ? "title" : "titles"} available</p></div></div>
        {result.items.length ? <div className="book-grid">{result.items.map((book) => <BookCard key={book.id} book={book} />)}</div> : <EmptyState title="No books found" description="Try another title or topic, or remove the filters to see the full catalogue." actionHref="/search" actionLabel="Clear search" icon="search" />}
      </div></section>
    </>
  );
}
