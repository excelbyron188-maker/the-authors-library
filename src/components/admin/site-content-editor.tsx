"use client";

import { useEffect, useRef, useState } from "react";
import { CloudUpload, Image as ImageIcon, LoaderCircle, Save, Globe2 } from "lucide-react";
import { toast } from "sonner";

const pages = [
  { key: "home", label: "Homepage", fields: [["eyebrow", "Hero eyebrow"], ["title", "Hero headline"], ["subtitle", "Hero description"], ["primaryButton", "Primary button text"], ["secondaryButton", "Secondary button text"], ["heroImageUrl", "Hero image"], ["introTitle", "Books section heading"], ["introSubtitle", "Books section description"], ["collectionsTitle", "Collections heading"], ["collectionsSubtitle", "Collections description"], ["bottomTitle", "Bottom call-to-action heading"], ["bottomSubtitle", "Bottom call-to-action description"]] },
  { key: "books", label: "Books catalogue", fields: [["title", "Page heading"], ["subtitle", "Page description"]] },
  { key: "collections", label: "Collections", fields: [["title", "Page heading"], ["subtitle", "Page description"]] },
  { key: "bundles", label: "Bundles", fields: [["title", "Page heading"], ["subtitle", "Page description"]] },
  { key: "quotes", label: "Quotes", fields: [["title", "Page heading"], ["subtitle", "Page description"]] },
  { key: "announcements", label: "Announcements", fields: [["title", "Page heading"], ["subtitle", "Page description"]] },
  { key: "help", label: "Help", fields: [["title", "Page heading"], ["subtitle", "Page description"], ["body", "Help page content"]] },
  { key: "privacy", label: "Privacy policy", fields: [["title", "Page heading"], ["subtitle", "Page description"], ["body", "Policy content"]] },
  { key: "terms", label: "Terms of use", fields: [["title", "Page heading"], ["subtitle", "Page description"], ["body", "Terms content"]] },
] as const;

type Pages = Record<string, Record<string, string>>;

export function SiteContentEditor() {
  const imageInputRef = useRef<HTMLInputElement>(null);
  const [values, setValues] = useState<Pages>({});
  const [active, setActive] = useState("home");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  useEffect(() => {
    fetch("/api/admin/site-content")
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok) throw new Error(payload?.error?.message ?? "Could not load content.");
        setValues(payload.data?.pages ?? {});
      })
      .catch((error) => toast.error(error instanceof Error ? error.message : "Could not load content."))
      .finally(() => setLoading(false));
  }, []);

  const page = pages.find((item) => item.key === active)!;

  function update(key: string, value: string) {
    setValues((old) => ({ ...old, [active]: { ...(old[active] ?? {}), [key]: value } }));
  }

  async function uploadHeroImage(file?: File) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Choose an image from your gallery or device storage.");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      toast.error("The hero image must be 8 MB or smaller.");
      return;
    }

    setUploadingImage(true);
    try {
      const signResponse = await fetch("/api/admin/site-content/image-sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const signing = await signResponse.json();
      if (!signResponse.ok) throw new Error(signing?.error?.message ?? "Could not prepare the image upload.");

      const form = new FormData();
      form.append("file", file);
      for (const [key, value] of Object.entries(signing.data.fields as Record<string, string | number>)) {
        form.append(key, String(value));
      }

      const cloudResponse = await fetch(signing.data.uploadUrl, { method: "POST", body: form });
      const cloud = await cloudResponse.json();
      if (!cloudResponse.ok) throw new Error(cloud?.error?.message ?? "The image service rejected the upload.");

      const completeResponse = await fetch("/api/admin/site-content/image-complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ publicId: signing.data.publicId }),
      });
      const completed = await completeResponse.json();
      if (!completeResponse.ok) throw new Error(completed?.error?.message ?? "Could not verify the uploaded image.");

      update("heroImageUrl", completed.data.secureUrl);
      toast.success("Hero image uploaded. Select Save changes to put it on the website.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Image upload failed.");
    } finally {
      setUploadingImage(false);
      if (imageInputRef.current) imageInputRef.current.value = "";
    }
  }

  async function save() {
    setSaving(true);
    try {
      const response = await fetch("/api/admin/site-content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pages: values }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error?.message ?? "Could not save content.");
      toast.success("Website content saved.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Save failed.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="site-content-editor">
      <div className="site-content-tabs">
        {pages.map((item) => (
          <button key={item.key} type="button" className={active === item.key ? "active" : ""} onClick={() => setActive(item.key)}>
            {item.label}
          </button>
        ))}
      </div>
      <section className="admin-card site-content-card">
        <div className="editor-section-title">
          <span>WEBSITE CONTENT</span>
          <h2>Edit {page.label.toLowerCase()}.</h2>
          <p>Changes are saved to the site content store and displayed on the public website.</p>
        </div>
        {loading ? (
          <p>Loading saved content…</p>
        ) : (
          page.fields.map(([key, label]) => (
            <div className="form-field" key={key}>
              <label htmlFor={`content-${key}`}>{label}</label>
              {key === "heroImageUrl" ? (
                <>
                  <div className="site-content-image-tools">
                    <input
                      ref={imageInputRef}
                      className="site-content-image-input"
                      type="file"
                      accept="image/*"
                      aria-label="Choose homepage hero image"
                      disabled={uploadingImage}
                      onChange={(event) => void uploadHeroImage(event.currentTarget.files?.[0])}
                    />
                    <div className="site-content-image-preview">
                      {values[active]?.[key] ? (
                        <img src={values[active][key]} alt="Current homepage hero" />
                      ) : (
                        <span><ImageIcon size={22} /> No hero image selected</span>
                      )}
                    </div>
                    <button
                      type="button"
                      className="button button-secondary"
                      disabled={uploadingImage}
                      onClick={() => {
                        if (!uploadingImage) imageInputRef.current?.click();
                      }}
                    >
                      {uploadingImage ? <LoaderCircle className="spin" size={16} /> : <CloudUpload size={16} />}
                      {uploadingImage ? "Uploading image…" : "Choose image from device"}
                    </button>
                  </div>
                  <input
                    id="content-heroImageUrl"
                    className="input"
                    value={values[active]?.[key] ?? ""}
                    onChange={(event) => update(key, event.target.value)}
                    placeholder="Or paste a public HTTPS image URL"
                  />
                  <span className="form-hint"><ImageIcon size={13} /> Select an image from your phone gallery, Files app, or computer. Maximum 8 MB.</span>
                </>
              ) : key.toLowerCase().includes("subtitle") || key === "body" || key === "title" || key === "introTitle" || key === "collectionsTitle" || key === "bottomTitle" ? (
                <textarea
                  id={`content-${key}`}
                  className="textarea"
                  rows={key === "body" ? 9 : 3}
                  value={values[active]?.[key] ?? ""}
                  onChange={(event) => update(key, event.target.value)}
                  placeholder={`Enter ${label.toLowerCase()}…`}
                />
              ) : (
                <input
                  id={`content-${key}`}
                  className="input"
                  value={values[active]?.[key] ?? ""}
                  onChange={(event) => update(key, event.target.value)}
                  placeholder={`Enter ${label.toLowerCase()}…`}
                />
              )}
            </div>
          ))
        )}
        <div className="admin-form-footer">
          <span className="form-hint"><Globe2 size={14} /> Save to update the website content.</span>
          <button type="button" className="button button-primary" disabled={loading || saving || uploadingImage} onClick={() => void save()}>
            <Save size={15} />{saving ? "Saving…" : "Save changes"}
          </button>
        </div>
      </section>
    </div>
  );
}
