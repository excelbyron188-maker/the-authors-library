"use client";
import { useState } from "react";
import { ShoppingBag, LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
export function BuyBundleButton({ bundleId }: { bundleId: string }) {
  const [loading, setLoading] = useState(false); const router = useRouter();
  async function checkout() { setLoading(true); try { const response = await fetch("/api/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items: [{ type: "BUNDLE", id: bundleId }] }) }); const result = await response.json(); if (!response.ok) throw new Error(result?.error?.message ?? "Unable to start checkout."); window.location.assign(result.data.checkoutUrl); } catch (error) { toast.error(error instanceof Error ? error.message : "Unable to start checkout."); setLoading(false); if (error instanceof Error && error.message.toLowerCase().includes("sign in")) router.push("/login"); } }
  return <button className="button button-primary" onClick={checkout} disabled={loading}>{loading ? <LoaderCircle className="spin" size={16}/> : <ShoppingBag size={16}/>} {loading ? "Preparing checkout" : "Get this bundle"}</button>;
}
