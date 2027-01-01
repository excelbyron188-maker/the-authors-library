"use client";

import { useState } from "react";
import { Heart } from "lucide-react";
import { toast } from "sonner";

export function WishlistButton({ bookId, initialSaved = false }: { bookId: string; initialSaved?: boolean }) {
  const [saved, setSaved] = useState(initialSaved);
  const [busy, setBusy] = useState(false);
  async function toggle() {
    if (busy) return;
    setBusy(true);
    try {
      const response = await fetch("/api/reader/wishlist", { method: saved ? "DELETE" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ bookId }) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result?.error?.message ?? "Please sign in to save books.");
      setSaved(!saved);
      toast.success(saved ? "Removed from your wishlist." : "Saved to your wishlist.");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Unable to update your wishlist."); }
    finally { setBusy(false); }
  }
  return <button type="button" className="button button-secondary" onClick={toggle} disabled={busy} aria-pressed={saved}><Heart size={16} fill={saved ? "currentColor" : "none"}/>{saved ? "Saved" : "Save book"}</button>;
}
