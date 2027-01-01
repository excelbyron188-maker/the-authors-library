"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { BookOpen, Check, Plus } from "lucide-react";
import { toast } from "sonner";
import { BookCover } from "@/components/store/book-card";
import { AdminUpload } from "@/components/admin/admin-upload";

type Book = { id: string; title: string; slug: string; authorName: string; coverImageUrl: string | null; currency: string; status: string };
type Initial = { id: string; coverImageUrl: string | null; name: string; slug: string; description: string; price: string; currency: string; status: string; bookIds: string[] };
export function BundleEditor({ books, initial }: { books: Book[]; initial?: Initial }) {
  const router = useRouter();
  const [coverUploaded, setCoverUploaded] = useState(Boolean(initial?.coverImageUrl));
  const [name, setName] = useState(initial?.name ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [price, setPrice] = useState(initial?.price ?? "");
  const [currency, setCurrency] = useState(initial?.currency ?? "NGN");
  const [status, setStatus] = useState(initial?.status ?? "DRAFT");
  const [selected, setSelected] = useState(initial?.bookIds ?? []);
  const [busy, setBusy] = useState(false);
  const slugify = (value: string) => value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 180);
  function toggle(id: string) { setSelected((current) => current.includes(id) ? current.filter((x) => x !== id) : [...current, id]); }
  async function save(event: FormEvent) {
    event.preventDefault();
    if (selected.length < 1) { toast.error("Add at least one published book to the bundle."); return; }
    setBusy(true);
    try {
      const endpoint = initial ? `/api/admin/bundles/${initial.id}` : "/api/admin/bundles";
      const response = await fetch(endpoint, { method: initial ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, slug, description, price: Number(price), currency, status, bookIds: selected }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result?.error?.message ?? "Unable to save bundle.");
      toast.success(status === "PUBLISHED" ? "Bundle published." : "Bundle saved.");
      if (!initial) router.replace(`/admin/bundles/${result.data.id}`); else router.refresh();
    } catch (error) { toast.error(error instanceof Error ? error.message : "Unable to save bundle."); }
    finally { setBusy(false); }
  }
  return <form className="collection-editor-grid" onSubmit={save}>
    <section className="admin-card collection-editor-main"><div className="editor-section-title"><span>BUNDLE CONTENT</span><h2>Make a thoughtful set.</h2><p>Choose related titles and arrange their reading order. A reader receives each included book in their personal library after verified payment.</p></div><div className="editor-subhead">Bundle artwork</div>{initial?.coverImageUrl && <div className="admin-cover-preview"><img src={initial.coverImageUrl} alt="Current bundle artwork"/><div><strong>Current artwork</strong><small>Shown on the bundle storefront and detail page.</small></div></div>}{initial?.id ? <AdminUpload bundleId={initial.id} kind="COVER" label="Bundle artwork · JPG, PNG, WebP or AVIF" onComplete={() => { setCoverUploaded(true); router.refresh(); }} /> : <div className="admin-upload-placeholder"><BookOpen size={19}/><p>Save the bundle first, then upload its custom artwork.</p></div>}{!coverUploaded && <span className="form-hint">Custom artwork is optional. Until added, the storefront uses a composition of included book covers.</span>}
      <div className="form-field"><label>Bundle name *</label><input className="input" required minLength={2} maxLength={160} value={name} onChange={(e) => { setName(e.target.value); if (!initial) setSlug(slugify(e.target.value)); }}/></div>
      <div className="form-field"><label>Public URL slug *</label><input className="input" required value={slug} onChange={(e) => setSlug(slugify(e.target.value))}/></div>
      <div className="form-field"><label>Description *</label><textarea className="textarea" rows={5} minLength={20} maxLength={6000} required value={description} onChange={(e) => setDescription(e.target.value)}/></div>
      <div className="form-field"><label>Books in this bundle · {selected.length} selected</label><div className="collection-book-picker">{books.map((book) => <label key={book.id} className={`collection-book-option ${selected.includes(book.id) ? "selected" : ""}`}><input type="checkbox" checked={selected.includes(book.id)} disabled={book.status !== "PUBLISHED" && !selected.includes(book.id)} onChange={() => toggle(book.id)}/><div className="collection-picker-cover"><BookCover book={book}/></div><span><strong>{book.title}</strong><small>{book.currency} · {book.status}</small></span><span className="collection-choice-check">{selected.includes(book.id) ? <Check size={15}/> : <Plus size={14}/>}</span></label>)}{!books.length && <p className="form-hint">Publish books first. Bundles can include published titles only.</p>}</div></div>
    </section>
    <aside className="admin-card collection-editor-side"><div className="editor-section-title"><span>PRICING & PUBLICATION</span><h2>Set the bundle price.</h2></div><div className="form-field"><label>Bundle price *</label><input className="input" type="number" step="0.01" min="0.01" required value={price} onChange={(e) => setPrice(e.target.value)}/></div><div className="form-field"><label>Currency</label><select className="select" value={currency} onChange={(e) => setCurrency(e.target.value)}><option value="NGN">NGN · Naira</option><option value="USD">USD · US Dollar</option><option value="GBP">GBP · Pound</option></select></div><div className="form-field"><label>Status</label><select className="select" value={status} onChange={(e) => setStatus(e.target.value)}><option value="DRAFT">Draft</option><option value="PUBLISHED">Published</option><option value="ARCHIVED">Archived</option></select></div><div className="admin-note"><BookOpen size={16}/> A bundle cannot mix currencies. Its books are granted individually after verified payment.</div><div className="collection-editor-actions"><button className="button button-primary" disabled={busy}>{busy ? "Saving…" : status === "PUBLISHED" ? "Publish bundle" : "Save bundle"}</button><Link href="/admin/bundles" className="button button-secondary">Cancel</Link></div></aside>
  </form>;
}
