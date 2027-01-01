"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ChevronLeft, ChevronRight, Moon, Sun } from "lucide-react";
import { toast } from "sonner";

type PreviewProps = {
  book: { id: string; slug: string; title: string; authorName: string; coverImageUrl: string | null };
  format: "PDF" | "EPUB";
};

export function PreviewReaderClient({ book, format }: PreviewProps) {
  const [theme, setTheme] = useState<"light" | "sepia" | "dark">("light");
  const [ready, setReady] = useState(format === "PDF");
  const targetRef = useRef<HTMLDivElement>(null);
  const renditionRef = useRef<any>(null);

  useEffect(() => {
    if (format !== "EPUB" || !targetRef.current) return;
    let alive = true;
    let ebook: any;
    let rendition: any;
    void (async () => {
      const module = await import("epubjs");
      if (!alive || !targetRef.current) return;
      ebook = module.default(`/api/reader/books/${book.id}/file?kind=preview&format=epub`);
      rendition = ebook.renderTo(targetRef.current, { width: "100%", height: "100%", spread: "none", flow: "paginated" });
      renditionRef.current = rendition;
      rendition.themes.register("light", { body: { color: "#26333b", background: "#fffdf9", "font-family": "Georgia, serif", "line-height": "1.8" } });
      rendition.themes.register("sepia", { body: { color: "#4d4034", background: "#f4ead7", "font-family": "Georgia, serif", "line-height": "1.8" } });
      rendition.themes.register("dark", { body: { color: "#e4e8e8", background: "#17232d", "font-family": "Georgia, serif", "line-height": "1.8" } });
      rendition.themes.select(theme);
      await rendition.display();
      if (alive) setReady(true);
    })().catch(() => toast.error("This preview could not be opened. Please try again later."));
    return () => { alive = false; try { rendition?.destroy(); ebook?.destroy(); } catch { /* already disposed */ } };
  // The rendition is created once for this selected preview format.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [book.id, format]);

  useEffect(() => { renditionRef.current?.themes?.select(theme); }, [theme]);

  return <div className={`preview-reader preview-theme-${theme}`}>
    <header className="preview-reader-topbar">
      <Link href={`/books/${book.slug}`} className="reader-back"><ArrowLeft size={17} /><span>Back to book</span></Link>
      <div className="preview-reader-heading"><strong>{book.title}</strong><small>Preview edition · {book.authorName}</small></div>
      <div className="preview-reader-actions">
        <button type="button" aria-label="Change reading theme" onClick={() => setTheme((value) => value === "light" ? "sepia" : value === "sepia" ? "dark" : "light")}>
          {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
        </button>
      </div>
    </header>
    <div className="preview-reader-note">You are reading a sample provided by the author. Purchase the book to unlock the complete edition.</div>
    <main className="preview-reader-main">
      {format === "PDF" ? <iframe title={`${book.title} preview`} src={`/api/reader/books/${book.id}/file?kind=preview&format=pdf`} /> : <div className="preview-epub-wrap"><div ref={targetRef} className="preview-epub-content" />{ready && <div className="preview-epub-controls"><button aria-label="Previous page" onClick={() => renditionRef.current?.prev()}><ChevronLeft size={20} /></button><button aria-label="Next page" onClick={() => renditionRef.current?.next()}><ChevronRight size={20} /></button></div>}</div>}
    </main>
    <footer className="preview-reader-footer"><span>Enjoying this sample?</span><Link href={`/books/${book.slug}`} className="button button-primary">View book & purchase</Link></footer>
  </div>;
}
