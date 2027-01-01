"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShoppingBag, LoaderCircle } from "lucide-react";
import { toast } from "sonner";

export function BuyBookButton({ bookId }: { bookId: string }) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  async function checkout() {
    setLoading(true);
    try {
      const response = await fetch("/api/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items: [{ type: "BOOK", id: bookId }] }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message ?? "Unable to start checkout.");
      window.location.assign(result.data.checkoutUrl);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to start checkout.");
      setLoading(false);
      if (error instanceof Error && error.message.toLowerCase().includes("sign in")) router.push("/login");
    }
  }
  return <button type="button" onClick={checkout} disabled={loading} className="button button-primary">{loading ? <LoaderCircle size={16} className="spin" /> : <ShoppingBag size={16} />} {loading ? "Preparing checkout" : "Buy this book"}</button>;
}
