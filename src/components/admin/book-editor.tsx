"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Check, ChevronLeft, ChevronRight, FileText, Info, Layers, Palette, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { AdminUpload } from "@/components/admin/admin-upload";

type Taxonomy = {
  categories: { id: string; name: string }[];
  genres: { id: string; name: string }[];
};

type Initial = {
  id: string;
  title: string;
  slug: string;
  subtitle: string | null;
  description: string;
  authorName: string;
  price: string;
  currency: string;
  coverImageUrl: string | null;
  status: string;
  allowPreview: boolean;
  isFeatured: boolean;
  categoryIds: string[];
  genreIds: string[];
  hasPdf: boolean;
  hasEpub: boolean;
  hasPreviewPdf: boolean;
  hasPreviewEpub: boolean;
};

export function BookEditor({
  taxonomy,
  initial,
  initialStep = 0,
}: {
  taxonomy: Taxonomy;
  initial?: Initial;
  initialStep?: number;
}) {
  const router = useRouter();
  const [step, setStep] = useState(() => Math.min(4, Math.max(0, initialStep)));
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(Boolean(initial));
  const [v, setV] = useState({
    title: initial?.title ?? "",
    slug: initial?.slug ?? "",
    subtitle: initial?.subtitle ?? "",
    description: initial?.description ?? "",
    authorName: initial?.authorName ?? process.env.NEXT_PUBLIC_AUTHOR_NAME ?? "The Author",
    price: initial?.price ?? "",
    currency: initial?.currency ?? "NGN",
    allowPreview: initial?.allowPreview ?? false,
    isFeatured: initial?.isFeatured ?? false,
    status: initial?.status ?? "DRAFT",
    categoryIds: initial?.categoryIds ?? ([] as string[]),
    genreIds: initial?.genreIds ?? ([] as string[]),
  });
  const [uploads, setUploads] = useState({
    cover: Boolean(initial?.coverImageUrl),
    pdf: Boolean(initial?.hasPdf),
    epub: Boolean(initial?.hasEpub),
    previewPdf: Boolean(initial?.hasPreviewPdf),
    previewEpub: Boolean(initial?.hasPreviewEpub),
  });

  const steps = [
    { label: "Book details", icon: Info },
    { label: "Cover artwork", icon: Palette },
    { label: "Book files", icon: FileText },
    { label: "Discoverability", icon: Layers },
    { label: "Pricing & publish", icon: Sparkles },
  ];
  const update = (key: keyof typeof v, value: string | boolean | string[]) =>
    setV((old) => ({ ...old, [key]: value }));
  const makeSlug = (value: string) =>
    value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 180);
  const categories = useMemo(() => taxonomy.categories, [taxonomy.categories]);

  async function save(e?: FormEvent, publish = false, continueAt?: number) {
    e?.preventDefault();

    if (v.title.trim().length < 2 || !v.slug || v.description.trim().length < 30 || !v.price) {
      toast.error("Complete the title, slug, description and price first.");
      setStep(0);
      return;
    }
    if (publish && !uploads.cover && !initial?.coverImageUrl) {
      toast.error("Upload a cover before publishing.");
      setStep(1);
      return;
    }
    if (publish && !uploads.pdf && !uploads.epub && !initial?.hasPdf && !initial?.hasEpub) {
      toast.error("Upload at least one full PDF or EPUB before publishing.");
      setStep(2);
      return;
    }

    setBusy(true);
    try {
      const body = {
        ...v,
        price: Number(v.price),
        categoryIds: v.categoryIds,
        genreIds: v.genreIds,
        status: publish ? "PUBLISHED" : initial ? v.status : "DRAFT",
      };
      const url = initial ? `/api/admin/books/${initial.id}` : "/api/admin/books";
      const response = await fetch(url, {
        method: initial ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error?.message ?? "Could not save book.");

      const id = initial?.id ?? payload?.data?.id;
      if (!id) throw new Error("The book was saved but its identifier was not returned.");

      setSaved(true);
      toast.success(publish ? "Book published." : "Book draft saved.");

      if (!initial) {
        const destination = continueAt === undefined
          ? `/admin/books/${id}`
          : `/admin/books/${id}?step=${continueAt}`;
        router.replace(destination);
      } else {
        router.refresh();
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save book.");
    } finally {
      setBusy(false);
    }
  }

  const Toggle = ({
    checked,
    onChange,
    label,
  }: {
    checked: boolean;
    onChange: (checked: boolean) => void;
    label: string;
  }) => (
    <label className="admin-toggle-line">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span>{label}</span>
    </label>
  );

  const DraftUploadPrompt = ({ targetStep, asset }: { targetStep: number; asset: string }) => (
    <div className="admin-upload-placeholder admin-upload-draft-prompt">
      {targetStep === 1 ? <Palette size={20} /> : <FileText size={20} />}
      <h3>Save this book as a draft first</h3>
      <p>
        {asset} will be uploaded directly from your device and securely attached to this book.
        Saving the draft first gives the upload a book record to attach to.
      </p>
      <button
        type="button"
        className="button button-primary"
        onClick={() => void save(undefined, false, targetStep)}
        disabled={busy}
      >
        {busy ? "Saving draft…" : targetStep === 1 ? "Save draft & choose cover" : "Save draft & choose files"}
        <ChevronRight size={15} />
      </button>
    </div>
  );

  return (
    <div className="book-editor-wrap">
      <div className="admin-stepper">
        {steps.map((item, index) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              type="button"
              className={`admin-step ${index === step ? "current" : ""} ${index < step ? "complete" : ""}`}
              onClick={() => setStep(index)}
            >
              <span className="admin-step-icon">
                {index < step ? <Check size={15} /> : <Icon size={15} />}
              </span>
              <span>
                <small>STEP {index + 1}</small>
                <strong>{item.label}</strong>
              </span>
            </button>
          );
        })}
      </div>

      <form className="admin-card book-editor-card" onSubmit={(event) => void save(event)}>
        {step === 0 && (
          <>
            <div className="editor-section-title">
              <span>01 / BOOK IDENTITY</span>
              <h2>Start with the story.</h2>
              <p>Set the title and the details readers will see on the bookstore.</p>
            </div>
            <div className="form-field">
              <label htmlFor="book-title">Book title *</label>
              <input
                id="book-title"
                className="input"
                required
                maxLength={200}
                value={v.title}
                onChange={(event) => {
                  update("title", event.target.value);
                  if (!initial) update("slug", makeSlug(event.target.value));
                }}
                placeholder="e.g. The Quiet Art of Becoming"
              />
            </div>
            <div className="form-field">
              <label htmlFor="book-slug">URL slug *</label>
              <input
                id="book-slug"
                className="input"
                required
                value={v.slug}
                onChange={(event) => update("slug", makeSlug(event.target.value))}
                placeholder="the-quiet-art-of-becoming"
              />
              <span className="form-hint">This creates the public book address.</span>
            </div>
            <div className="form-field">
              <label htmlFor="book-subtitle">Subtitle</label>
              <input
                id="book-subtitle"
                className="input"
                maxLength={240}
                value={v.subtitle}
                onChange={(event) => update("subtitle", event.target.value)}
                placeholder="A short line that adds context"
              />
            </div>
            <div className="form-field">
              <label htmlFor="book-description">Book description * (minimum 30 characters)</label>
              <textarea
                id="book-description"
                className="textarea"
                rows={7}
                required
                minLength={30}
                maxLength={12000}
                value={v.description}
                onChange={(event) => update("description", event.target.value)}
                placeholder="Describe the promise, ideas and themes of this book…"
              />
            </div>
            <div className="form-field">
              <label htmlFor="book-author">Author name</label>
              <input
                id="book-author"
                className="input"
                value={v.authorName}
                onChange={(event) => update("authorName", event.target.value)}
                maxLength={160}
              />
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <div className="editor-section-title">
              <span>02 / COVER ARTWORK</span>
              <h2>Give the book its face.</h2>
              <p>Choose a cover image from your phone gallery or computer. The uploaded cover appears on the public bookstore.</p>
            </div>
            {initial?.coverImageUrl && (
              <div className="admin-cover-preview">
                <img src={initial.coverImageUrl} alt="Current book cover" />
                <div>
                  <strong>Current cover</strong>
                  <small>The cover shown on the storefront.</small>
                </div>
              </div>
            )}
            {initial?.id ? (
              <AdminUpload
                bookId={initial.id}
                kind="COVER"
                label="Book cover · JPG, PNG, WebP or AVIF"
                onComplete={() => {
                  setUploads((previous) => ({ ...previous, cover: true }));
                  router.refresh();
                }}
              />
            ) : (
              <DraftUploadPrompt targetStep={1} asset="Your cover image" />
            )}
            <div className="admin-note">
              <Info size={16} /> Recommended cover ratio is 3:4. A maximum of 8 MB is accepted.
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <div className="editor-section-title">
              <span>03 / MANUSCRIPT FILES</span>
              <h2>Prepare the reading experience.</h2>
              <p>Choose PDF or EPUB files directly from your device storage. Your full manuscript stays private.</p>
            </div>
            {initial?.id ? (
              <>
                <AdminUpload bookId={initial.id} kind="FULL_PDF" label="Full book · PDF" onComplete={() => setUploads((previous) => ({ ...previous, pdf: true }))} />
                <AdminUpload bookId={initial.id} kind="FULL_EPUB" label="Full book · EPUB" onComplete={() => setUploads((previous) => ({ ...previous, epub: true }))} />
                <div className="editor-subhead">Optional public preview</div>
                <AdminUpload bookId={initial.id} kind="PREVIEW_PDF" label="Preview excerpt · PDF" onComplete={() => setUploads((previous) => ({ ...previous, previewPdf: true }))} />
                <AdminUpload bookId={initial.id} kind="PREVIEW_EPUB" label="Preview excerpt · EPUB" onComplete={() => setUploads((previous) => ({ ...previous, previewEpub: true }))} />
              </>
            ) : (
              <DraftUploadPrompt targetStep={2} asset="Your book files" />
            )}
            <div className="admin-note">
              <Info size={16} /> PDF and EPUB manuscript files are private and never use a permanent public delivery URL.
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <div className="editor-section-title">
              <span>04 / DISCOVERABILITY</span>
              <h2>Help readers find it.</h2>
              <p>Choose categories and genres. These will shape filters and collection recommendations.</p>
            </div>
            <div className="form-field">
              <label>Categories</label>
              <div className="admin-choice-grid">
                {categories.map((category) => (
                  <label key={category.id} className={`admin-choice ${v.categoryIds.includes(category.id) ? "selected" : ""}`}>
                    <input
                      type="checkbox"
                      checked={v.categoryIds.includes(category.id)}
                      onChange={(event) => update("categoryIds", event.target.checked ? [...v.categoryIds, category.id] : v.categoryIds.filter((id) => id !== category.id))}
                    />
                    {category.name}
                  </label>
                ))}
              </div>
            </div>
            <div className="form-field">
              <label>Genres</label>
              <div className="admin-choice-grid">
                {taxonomy.genres.map((genre) => (
                  <label key={genre.id} className={`admin-choice ${v.genreIds.includes(genre.id) ? "selected" : ""}`}>
                    <input
                      type="checkbox"
                      checked={v.genreIds.includes(genre.id)}
                      onChange={(event) => update("genreIds", event.target.checked ? [...v.genreIds, genre.id] : v.genreIds.filter((id) => id !== genre.id))}
                    />
                    {genre.name}
                  </label>
                ))}
              </div>
            </div>
            <Toggle checked={v.isFeatured} onChange={(checked) => update("isFeatured", checked)} label="Feature this book on the storefront" />
            <Toggle checked={v.allowPreview} onChange={(checked) => update("allowPreview", checked)} label="Enable the reader preview area" />
          </>
        )}

        {step === 4 && (
          <>
            <div className="editor-section-title">
              <span>05 / PRICING & PUBLICATION</span>
              <h2>Set the value and go live.</h2>
              <p>Prices are stored and validated by the server. The reader-facing checkout never trusts browser-submitted amounts.</p>
            </div>
            <div className="form-field">
              <label htmlFor="book-price">Price *</label>
              <div className="price-input-row">
                <input
                  id="book-price"
                  className="input"
                  type="number"
                  min="1"
                  step="0.01"
                  required
                  value={v.price}
                  onChange={(event) => update("price", event.target.value)}
                  placeholder="0.00"
                />
                <select className="select" value={v.currency} onChange={(event) => update("currency", event.target.value)}>
                  <option value="NGN">NGN · Naira</option>
                  <option value="USD">USD · US Dollar</option>
                  <option value="GBP">GBP · Pound</option>
                </select>
              </div>
            </div>
            {initial ? (
              <div className="form-field">
                <label htmlFor="book-status">Publication status</label>
                <select id="book-status" className="select" value={v.status} onChange={(event) => update("status", event.target.value)}>
                  <option value="DRAFT">Draft · not visible to readers</option>
                  <option value="PUBLISHED">Published · visible in the bookstore</option>
                  <option value="ARCHIVED">Archived · removed from discovery</option>
                </select>
                <span className="form-hint">Changing status takes effect when you save. Paid orders and reader entitlements remain in the database.</span>
              </div>
            ) : (
              <div className="admin-note">
                <Info size={16} />
                New books are saved as drafts first. Upload the cover and at least one full PDF or EPUB, then publish from the saved book.
              </div>
            )}
            <div className="publish-readiness">
              <div>
                <strong>Cover artwork</strong>
                <span className={uploads.cover || initial?.coverImageUrl ? "ready" : "pending"}>
                  {uploads.cover || initial?.coverImageUrl ? "Ready" : "Required"}
                </span>
              </div>
              <div>
                <strong>Full manuscript</strong>
                <span className={uploads.pdf || uploads.epub || initial?.hasPdf || initial?.hasEpub ? "ready" : "pending"}>
                  {uploads.pdf || uploads.epub || initial?.hasPdf || initial?.hasEpub ? "Ready" : "Required"}
                </span>
              </div>
              <div>
                <strong>Book details</strong>
                <span className="ready">Complete this form</span>
              </div>
            </div>
            <Toggle checked={v.allowPreview} onChange={(checked) => update("allowPreview", checked)} label="Allow public readers to access the uploaded preview" />
            <p className="form-hint">Publishing is enabled only after a cover and at least one full PDF or EPUB have been verified.</p>
          </>
        )}

        <div className="admin-form-footer">
          <Link href="/admin/books" className="button button-secondary">Cancel</Link>
          <div>
            {step > 0 && (
              <button type="button" className="button button-secondary" onClick={() => setStep((current) => current - 1)}>
                <ChevronLeft size={16} /> Back
              </button>
            )}
            {step < 4 ? (
              <button type="button" className="button button-primary" onClick={() => setStep((current) => current + 1)}>
                Continue <ChevronRight size={16} />
              </button>
            ) : (
              <>
                <button type="button" className="button button-secondary" disabled={busy} onClick={() => void save()}>
                  {!initial ? "Save draft" : v.status === "PUBLISHED" ? "Save changes" : v.status === "ARCHIVED" ? "Save archive status" : "Save draft"}
                </button>
                <button type="button" className="button button-primary" disabled={busy || !initial} onClick={() => void save(undefined, true)}>
                  {busy ? "Saving…" : "Publish book"} <Sparkles size={15} />
                </button>
              </>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}
