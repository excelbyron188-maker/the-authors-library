import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { formatMoney } from "@/lib/utils";

export type BookCardData = {
  id: string;
  slug: string;
  title: string;
  subtitle?: string | null;
  authorName: string;
  price: string;
  currency: string;
  coverImageUrl?: string | null;
  isFeatured?: boolean;
};

const coverTones = [
  ["#174c86", "#10283f"], ["#276b68", "#173f48"], ["#8a755b", "#3d4b44"], ["#66817b", "#263e45"],
  ["#9b7f68", "#5e5660"], ["#517b9b", "#263f5d"],
];

export function BookCover({ book, className = "" }: { book: Pick<BookCardData, "title" | "authorName" | "coverImageUrl" | "id">; className?: string }) {
  const palette = coverTones[(book.id.charCodeAt(0) || 0) % coverTones.length];
  return (
    <div className={`book-cover-wrap ${className}`}>
      {book.coverImageUrl ? (
        <Image src={book.coverImageUrl} alt={`Cover of ${book.title}`} fill sizes="(max-width: 720px) 46vw, 240px" />
      ) : (
        <div className="book-cover-fallback" style={{ "--cover-a": palette[0], "--cover-b": palette[1] } as React.CSSProperties}>
          <small>{process.env.NEXT_PUBLIC_AUTHOR_NAME ?? "The Author"}</small>
          <strong>{book.title}</strong>
          <span>{book.authorName}</span>
        </div>
      )}
    </div>
  );
}

export function BookCard({ book, label }: { book: BookCardData; label?: string }) {
  return (
    <article className="book-card">
      <Link href={`/books/${book.slug}`} aria-label={`View ${book.title}`}>
        <div style={{ position: "relative" }}>
          <BookCover book={book} />
          {(label || book.isFeatured) && <span className="cover-chip">{label ?? "Featured"}</span>}
        </div>
        <div className="book-card-meta">
          <h3 className="book-title">{book.title}</h3>
          <p className="book-author">{book.authorName}</p>
          <div className="book-card-bottom">
            <span className="book-price">{formatMoney(book.price, book.currency)}</span>
            <span className="book-type"><ArrowUpRight size={13} /></span>
          </div>
        </div>
      </Link>
    </article>
  );
}
