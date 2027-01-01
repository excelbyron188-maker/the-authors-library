"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ChevronLeft, ChevronRight, Minus, Plus, BookmarkPlus, Moon, Sun, BookOpen, PanelLeftClose, Maximize2, Download } from "lucide-react";
import { toast } from "sonner";

type ReaderProps = { book: { id: string; title: string; authorName: string; coverImageUrl: string | null; format: "PDF" | "EPUB" }; initialProgress: { position: string; progressPercent: number } | null };

export function ReaderClient({ book, initialProgress }: ReaderProps) {
  const [progress, setProgress] = useState(initialProgress?.progressPercent ?? 0);
  const [position, setPosition] = useState(initialProgress?.position ?? "0");
  const [fontSize, setFontSize] = useState(100);
  const [theme, setTheme] = useState<"light" | "sepia" | "dark">("light");
  const [tocOpen, setTocOpen] = useState(false);
  const bookRef = useRef<HTMLDivElement>(null);
  const renditionRef = useRef<any>(null);
  const lastSaveRef = useRef(0);
  const sessionIdRef = useRef("");
  const latestPositionRef = useRef(position);
  const latestProgressRef = useRef(progress);
  const lastInteractionRef = useRef(0);
  latestPositionRef.current = position;
  latestProgressRef.current = progress;

  const saveProgress = useCallback(async (nextPosition: string, nextPercent: number) => {
    const activeSessionId = sessionIdRef.current;
    if (!activeSessionId) return;
    lastInteractionRef.current = Date.now();
    const response = await fetch("/api/reader/progress", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ bookId: book.id, position: nextPosition.slice(0, 500), progressPercent: Math.min(100, Math.max(0, nextPercent)), sessionId: activeSessionId, active: true }) });
    if (!response.ok) { toast.error("Reading progress could not be saved. Check your connection."); return; }
    latestPositionRef.current = nextPosition; latestProgressRef.current = nextPercent; setPosition(nextPosition); setProgress(nextPercent); lastSaveRef.current = Date.now();
  }, [book.id]);

  useEffect(() => {
    let active = true; let interval: ReturnType<typeof setInterval> | undefined;
    async function start() {
      const response = await fetch("/api/reader/session/start", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ bookId: book.id }) });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) { toast.error(payload?.error?.message ?? "Unable to start reading session."); return; }
      const id = payload?.data?.sessionId as string; if (!active) { if (id) void fetch("/api/reader/session/end", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sessionId: id }), keepalive: true }); return; } sessionIdRef.current = id;
      interval = setInterval(async () => {
        if (document.visibilityState !== "visible" || !id) return;
        const active = Date.now() - lastInteractionRef.current < 90_000;
        await fetch("/api/reader/progress", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ bookId: book.id, position: latestPositionRef.current, progressPercent: latestProgressRef.current, sessionId: id, active }) });
      }, 30_000);
    }
    void start();
    return () => { active = false; if (interval) clearInterval(interval); const currentId = sessionIdRef.current; sessionIdRef.current = ""; if (currentId) { void fetch("/api/reader/progress", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ bookId: book.id, position: latestPositionRef.current, progressPercent: latestProgressRef.current, sessionId: currentId, active: Date.now() - lastInteractionRef.current < 90_000 }), keepalive: true }).finally(() => fetch("/api/reader/session/end", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sessionId: currentId }), keepalive: true })); } };
  // Session is started once per book mount; current progress is sampled in the interval below.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [book.id]);

  useEffect(() => {
    if (book.format !== "EPUB" || !bookRef.current) return;
    let alive = true; let ebook: any;
    let rendition: any;
    let initialLocation = true;
    void (async () => {
      const module = await import("epubjs");
      if (!alive || !bookRef.current) return;
      ebook = module.default(`/api/reader/books/${book.id}/file?format=epub`);
      rendition = ebook.renderTo(bookRef.current, { width: "100%", height: "100%", spread: "none", flow: "paginated", manager: "continuous" });
      renditionRef.current = rendition;
      rendition.themes.register("light", { body: { color: "#26333b", background: "#fffdf9", "font-family": "Georgia, serif", "line-height": "1.8" } });
      rendition.themes.register("sepia", { body: { color: "#4d4034", background: "#f4ead7", "font-family": "Georgia, serif", "line-height": "1.8" } });
      rendition.themes.register("dark", { body: { color: "#e4e8e8", background: "#17232d", "font-family": "Georgia, serif", "line-height": "1.8" } });
      rendition.themes.select(theme);
      rendition.themes.fontSize(`${fontSize}%`);
      rendition.on("relocated", (location: { start?: { cfi?: string; percentage?: number } }) => {
        const cfi = location.start?.cfi; const percentage = Math.max(0, Math.min(100, (location.start?.percentage ?? 0) * 100));
        if (!cfi) return;
        setPosition(cfi); setProgress(percentage);
        if (initialLocation) { initialLocation = false; return; }
        lastInteractionRef.current = Date.now();
        if (Date.now() - lastSaveRef.current > 20_000) void saveProgress(cfi, percentage);
      });
      const initial = initialProgress?.position && initialProgress.position !== "0" ? initialProgress.position : undefined;
      await rendition.display(initial);
      // If the initial relocation event was delayed, treat subsequent navigation as reader activity.
      initialLocation = false;
      await ebook.locations.generate(1200);
    })().catch(() => toast.error("This EPUB could not be opened. Please retry or contact support."));
    return () => { alive = false; try { rendition?.destroy(); ebook?.destroy(); } catch { /* already disposed */ } };
  // EPUB document should only be loaded when this book changes; theme and font settings are applied separately.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [book.id, book.format]);

  useEffect(() => { renditionRef.current?.themes?.select(theme); }, [theme]);
  useEffect(() => { renditionRef.current?.themes?.fontSize(`${fontSize}%`); }, [fontSize]);

  async function addBookmark() {
    const response = await fetch("/api/reader/bookmarks", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ bookId: book.id, position, label: `Reading point · ${Math.round(progress)}%` }) });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) toast.error(payload?.error?.message ?? "Could not add bookmark."); else toast.success("Bookmark saved.");
  }
  async function endSession() { const currentId = sessionIdRef.current; if (!currentId) return; sessionIdRef.current = ""; await fetch("/api/reader/session/end", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sessionId: currentId }), keepalive: true }); }
  async function toggleFullscreen() { const el = document.querySelector(".reader-workspace"); if (!el) return; try { if (!document.fullscreenElement) await el.requestFullscreen(); else await document.exitFullscreen();  } catch { toast.error("Fullscreen is not available in this browser."); } }

  return <div className={`reader-shell reader-theme-${theme}`}>
    <header className="reader-topbar"><Link href="/library" onClick={() => void endSession()} className="reader-back"><ArrowLeft size={17}/><span>My library</span></Link><div className="reader-book-title"><strong>{book.title}</strong><small>{book.authorName}</small></div><div className="reader-top-actions"><button title="Decrease text size" onClick={() => setFontSize((v) => Math.max(80, v - 5))}><Minus size={16}/></button><span>{fontSize}%</span><button title="Increase text size" onClick={() => setFontSize((v) => Math.min(150, v + 5))}><Plus size={16}/></button><button title="Save bookmark" onClick={addBookmark}><BookmarkPlus size={17}/></button><button title="Toggle reading theme" onClick={() => setTheme((v) => v === "light" ? "sepia" : v === "sepia" ? "dark" : "light")}>{theme === "dark" ? <Sun size={17}/> : <Moon size={17}/>}</button><button title="Fullscreen" onClick={toggleFullscreen}><Maximize2 size={16}/></button></div></header>
    <div className="reader-progress-bar"><span style={{ width: `${progress}%` }}/></div>
    <div className="reader-workspace">
      <aside className={`reader-side ${tocOpen ? "reader-side-open" : ""}`}><button onClick={() => setTocOpen(false)} className="reader-side-close"><PanelLeftClose size={17}/> Close</button><div className="reader-side-cover">{book.coverImageUrl ? <img src={book.coverImageUrl} alt=""/> : <div>{book.title}</div>}</div><h2>{book.title}</h2><p>{book.authorName}</p><div className="reader-side-stat"><strong>{Math.round(progress)}%</strong><span>read</span></div><div className="progress-track"><span style={{ width: `${progress}%` }}/></div><button className="button button-secondary reader-side-action" onClick={addBookmark}><BookmarkPlus size={15}/> Add bookmark</button><a className="button button-secondary reader-side-action" href={`/api/reader/books/${book.id}/file?format=${book.format.toLowerCase()}`}><Download size={15}/> Download for offline reading</a></aside>
      <main className="reader-canvas-wrap">
        <div className="reader-canvas-head"><button onClick={() => setTocOpen((v) => !v)}><BookOpen size={16}/> Book details</button><span>{Math.round(progress)}% complete</span></div>
        {book.format === "PDF" ? <div className="pdf-reader-frame"><iframe title={`Reading ${book.title}`} src={`/api/reader/books/${book.id}/file`} /></div> : <div className="epub-reader-stage"><div ref={bookRef} className="epub-reader-view"/><div className="epub-nav-controls"><button onClick={() => renditionRef.current?.prev()} aria-label="Previous page"><ChevronLeft size={19}/></button><button onClick={() => renditionRef.current?.next()} aria-label="Next page"><ChevronRight size={19}/></button></div></div>}
        {book.format === "PDF" && <div className="reader-manual-progress"><span>Progress estimate</span><input aria-label="Reading progress" type="range" min="0" max="100" step="1" value={progress} onChange={(e) => { const value = Number(e.target.value); lastInteractionRef.current = Date.now(); latestProgressRef.current = value; setProgress(value); }} onMouseUp={() => void saveProgress(position, progress)} onTouchEnd={() => void saveProgress(position, progress)}/><strong>{Math.round(progress)}%</strong><button className="button button-small button-secondary" onClick={() => void saveProgress(`pdf:${Math.round(progress)}`, progress)}>Save progress</button></div>}
      </main>
    </div>
    <footer className="reader-footer"><span>Take your time. A good idea is worth sitting with.</span><span>Progress is saved to your library.</span></footer>
  </div>;
}
