"use client";

import { useState } from "react";
import { Share2, Check } from "lucide-react";
import { toast } from "sonner";

export function QuoteShareButton({ quote }: { quote: string }) {
  const [copied, setCopied] = useState(false);
  async function share() {
    try {
      if (navigator.share) await navigator.share({ text: quote });
      else {
        await navigator.clipboard.writeText(quote);
        setCopied(true);
        toast.success("Quote copied to clipboard.");
        setTimeout(() => setCopied(false), 1600);
      }
    } catch (error) {
      if (error instanceof Error && error.name !== "AbortError") toast.error("Unable to share this quote.");
    }
  }
  return <button type="button" className="quote-share" aria-label="Share quote" onClick={share}>{copied ? <Check size={14} /> : <Share2 size={14} />}</button>;
}
