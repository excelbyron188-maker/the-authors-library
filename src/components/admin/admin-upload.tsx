"use client";
import { useId, useRef, useState } from "react";
import { CloudUpload, FileCheck2, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
type Kind = "COVER" | "FULL_PDF" | "FULL_EPUB" | "PREVIEW_PDF" | "PREVIEW_EPUB";

export function AdminUpload({ bookId, collectionId, bundleId, kind, label, onComplete }: { bookId?: string; collectionId?: string; bundleId?: string; kind: Kind; label: string; onComplete?: () => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function upload(file?: File) {
    if (!file) return;
    const isCover = kind === "COVER";
    const max = isCover ? 8 * 1024 * 1024 : 120 * 1024 * 1024;
    const ext = file.name.split(".").pop()?.toLowerCase();
    const valid = isCover ? ["jpg", "jpeg", "png", "webp", "avif"].includes(ext ?? "") : kind.endsWith("PDF") ? ext === "pdf" : ext === "epub";
    if (!valid || file.size > max) {
      toast.error(`Choose a valid ${isCover ? "image" : "book file"} under ${isCover ? "8" : "120"} MB.`);
      return;
    }
    setBusy(true);
    setDone(false);
    try {
      const sign = await fetch("/api/admin/uploads/sign", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ bookId, collectionId, bundleId, kind }) });
      const signing = await sign.json();
      if (!sign.ok) throw new Error(signing?.error?.message ?? "Could not authorize upload.");
      const form = new FormData();
      form.append("file", file);
      for (const [key, value] of Object.entries(signing.data.fields as Record<string, string | number>)) form.append(key, String(value));
      const cloud = await fetch(signing.data.uploadUrl, { method: "POST", body: form });
      const uploaded = await cloud.json();
      if (!cloud.ok) throw new Error(uploaded?.error?.message ?? "Cloudinary rejected the upload.");
      const complete = await fetch("/api/admin/uploads/complete", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ uploadIntentId: signing.data.uploadIntentId, format: uploaded.format }) });
      const result = await complete.json();
      if (!complete.ok) throw new Error(result?.error?.message ?? "Could not verify uploaded file.");
      setDone(true);
      toast.success(`${label} uploaded and verified.`);
      onComplete?.();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Upload failed.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className={`admin-upload-zone ${done ? "upload-complete" : ""}`}>
      <input
        ref={inputRef}
        id={inputId}
        className="admin-upload-input"
        type="file"
        accept={kind === "COVER" ? "image/png,image/jpeg,image/webp,image/avif" : kind.endsWith("PDF") ? "application/pdf,.pdf" : ".epub,application/epub+zip"}
        disabled={busy}
        onChange={(event) => void upload(event.target.files?.[0])}
        style={{ position: "absolute", width: 1, height: 1, padding: 0, margin: -1, overflow: "hidden", clip: "rect(0,0,0,0)", whiteSpace: "nowrap", border: 0 }}
      />
      <span className="admin-upload-icon">{busy ? <LoaderCircle className="spin" /> : done ? <FileCheck2 /> : <CloudUpload />}</span>
      <div>
        <strong>{done ? `${label} uploaded` : label}</strong>
        <small>{busy ? "Uploading securely…" : done ? "Verified and attached to its publishing record" : "Select a file to upload through a signed one-time authorization."}</small>
      </div>
      <label
        htmlFor={inputId}
        aria-disabled={busy}
        className={`button button-secondary button-small`}
        style={{ cursor: busy ? "not-allowed" : "pointer", opacity: busy ? 0.6 : 1 }}
      >
        {busy ? "Uploading…" : done ? "Replace file" : "Choose file"}
      </label>
    </div>
  );
}
