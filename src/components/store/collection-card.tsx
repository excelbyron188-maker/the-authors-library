import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

type CollectionData = { id: string; slug: string; name: string; description: string; coverImageUrl?: string | null; _count?: { books: number }; books?: Array<{ id: string }> };

export function CollectionCard({ collection, index = 0 }: { collection: CollectionData; index?: number }) {
  const count = collection._count?.books ?? collection.books?.length ?? 0;
  return (
    <Link href={`/collections/${collection.slug}`} className="collection-card" style={collection.coverImageUrl ? { backgroundImage: `linear-gradient(90deg,rgba(16,40,63,.78),rgba(16,40,63,.2)),url(${collection.coverImageUrl})`, backgroundSize: "cover", backgroundPosition: "center" } : undefined} aria-label={`Explore ${collection.name}`}>
      <div className="collection-overline">Curated reading · {String(index + 1).padStart(2, "0")}</div>
      <div>
        <div className="collection-name">{collection.name}</div>
        <div className="collection-foot">
          <span>{count} {count === 1 ? "book" : "books"}</span>
          <span className="collection-stack" aria-hidden="true"><span /><span /><span /></span>
          <ArrowUpRight size={19} />
        </div>
      </div>
    </Link>
  );
}
