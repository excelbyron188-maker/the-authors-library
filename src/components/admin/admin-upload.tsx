"use client";

import { useId, useRef, useState } from "react";
import { CloudUpload, FileCheck2, LoaderCircle } from "lucide-react";
import { toast } from "sonner";

type Kind = "COVER" | "FULL_PDF" | "FULL_EPUB" | "PREVIEW_PDF" | "PREVIEW_EPUB";

const COVER_FORMATS = ["jpg", "jpeg", "png", "webp", "avif"];

export function AdminUpload({
  bookId,
  collectionId,
  bundleId,
  kind,
  label,
  onComplete,
}: {
  bookId?: string;
  collectionId?: string;
  bundleId?: string;
  kind: Kind;
  label: string;
  onComplete?: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [fileName, setFileName] = useState("");

  const isCover = kind === "COVER";
  const isPdf = kind.endsWith("PDF");
  const accept = isCover
    ? "image/*,.jpg,.jpeg,.png,.webp,.avif"
    : isPdf
      ? "application/pdf,.pdf"
      : ".epub,application/epub+zip";

  function openPicker() {
    if (busy) return;
    const input = inputRef.current;
    if (!input) return;
    input.value = "";
    // Keep this synchronous inside the click handler so mobile browsers
    // recognize it as a user gesture and open the native gallery/files picker.
    input.click();
  }

  async function upload(file?: File) {
    if (!file) return;

    const max = isCover ? 8 * 1024 * 1024 : 120 * 1024 * 1024;
    const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
    const valid = isCover
      ? COVER_FORMATS.includes(extension)
      : isPdf
        ? extension === "pdf"
        : extension === "epub";

    if (!valid) {
      toast.error(
        isCover
          ? "Choose a JPG, PNG, WebP or AVIF image from your gallery."
          : isPdf
            ? "Choose a PDF file from your device."
            : "Choose an EPUB file from your device.",
      );
      return;
    }

    if (file.size > max) {
      toast.error(`This file is too large. The maximum size is ${isCover ? "8 MB" : "120 MB"}.`);
      return;
    }

    setFileName(file.name);
    setBusy(true);
    setDone(false);

    try {
      const sign = await fetch("/api/admin/uploads/sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookId, collectionId, bundleId, kind }),
      });
      const signing = await sign.json();
      if (!sign.ok) throw new Error(signing?.error?.message ?? "Could not authorize this upload.");

      const form = new FormData();
      form.append("file", file);
      for (const [key, value] of Object.entries(signing.data.fields as Record<string, string | number>)) {
        form.append(key, String(value));
      }

      const cloud = await fetch(signing.data.uploadUrl, { method: "POST", body: form });
      const uploaded = await cloud.json();
      if (!cloud.ok) throw new Error(uploaded?.error?.message ?? "The file service rejected this upload.");

      const complete = await fetch("/api/admin/uploads/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          uploadIntentId: signing.data.uploadIntentId,
          format: uploaded.format,
        }),
      });
      const result = await complete.json();
      if (!complete.ok) throw new Error(result?.error?.message ?? "Could not verify and attach the uploaded file.");

      setDone(true);
      toast.success(`${label} uploaded and attached.`);
      onComplete?.();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Upload failed. Please try again.");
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
        accept={accept}
        disabled={busy}
        aria-label={isCover ? "Select a book cover image" : isPdf ? "Select a PDF book file" : "Select an EPUB book file"}
        onChange={(event) => void upload(event.currentTarget.files?.[0])}
        style={{
          position: "absolute",
          width: 1,
          height: 1,
          padding: 0,
          margin: -1,
          overflow: "hidden",
          clipPath: "inset(50%)",
          whiteSpace: "nowrap",
          border: 0,
        }}
      />
      <span className="admin-upload-icon">
        {busy ? <LoaderCircle className="spin" /> : done ? <FileCheck2 /> : <CloudUpload />}
      </span>
      <div>
        <strong>{done ? `${label} uploaded` : label}</strong>
        <small>
          {busy
            ? `Uploading ${fileName || "your file"} securely…`
            : done
              ? `${fileName || "Your file"} is verified and attached.`
              : isCover
                ? "Choose an image from your phone gallery or computer."
                : "Choose a PDF or EPUB directly from your device storage."}
        </small>
      </div>
      <button
        type="button"
        className="button button-secondary button-small admin-upload-pick"
        onClick={openPicker}
        disabled={busy}
        aria-controls={inputId}
      >
        {busy ? "Uploading…" : done ? "Replace file" : isCover ? "Choose image" : "Choose file"}
      </button>
    </div>
  );
}
