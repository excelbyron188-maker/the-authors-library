"use client";

import { useState } from "react";
import { Star, Send } from "lucide-react";
import { toast } from "sonner";

export function ReviewForm({ bookId }: { bookId: string }) {
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    try {
      const response = await fetch("/api/reviews", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ bookId, rating, title, body }) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result?.error?.message ?? "Your review could not be submitted.");
      toast.success("Review submitted for moderation."); setTitle(""); setBody("");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Your review could not be submitted."); }
    finally { setBusy(false); }
  }
  return <form className="review-form" onSubmit={submit}>
    <div><span className="field-label">Your rating</span><div className="rating-picker" role="radiogroup" aria-label="Book rating">{[1,2,3,4,5].map((value) => <button type="button" key={value} aria-label={`${value} stars`} aria-pressed={rating === value} onClick={() => setRating(value)}><Star size={22} fill={value <= rating ? "currentColor" : "none"}/></button>)}</div></div>
    <label className="field-label">Review title <input className="form-input" maxLength={160} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="A thought to sum it up"/></label>
    <label className="field-label">Your review <textarea className="form-input" required minLength={20} maxLength={3000} rows={4} value={body} onChange={(event) => setBody(event.target.value)} placeholder="What stood out to you? Share a considered review."/></label>
    <button className="button button-primary" disabled={busy || body.trim().length < 20}>{busy ? "Submitting…" : "Submit review"} <Send size={15}/></button>
    <small>Reviews are checked before appearing publicly. You must own the book and have read at least 5%.</small>
  </form>;
}
