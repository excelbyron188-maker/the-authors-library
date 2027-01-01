import { listPublishedCollections } from "@/lib/services/catalogue";
import { CollectionCard } from "@/components/store/collection-card";
import { EmptyState } from "@/components/shared/empty-state";
import { getPageContent } from "@/lib/services/site-content";

export default async function CollectionsPage() { const page = await getPageContent("collections");
  const collections = await listPublishedCollections();
  return <>
    <section className="page-hero"><div className="container"><div className="breadcrumbs">Discover <span>·</span> Collections</div><h1 className="page-title">{page.title || "Paths through the library."}</h1><p className="page-copy">{page.subtitle || "Curated collections bring related books together, so you can follow an idea a little further."}</p></div></section>
    <section className="section"><div className="container">{collections.length ? <div className="collection-grid">{collections.map((collection, index) => <CollectionCard key={collection.id} collection={collection} index={index} />)}</div> : <EmptyState title="Collections are being curated" description="The author is bringing books together into thoughtful reading paths. Browse the full catalogue in the meantime." actionHref="/search" actionLabel="Explore books" />}</div></section>
  </>;
}
