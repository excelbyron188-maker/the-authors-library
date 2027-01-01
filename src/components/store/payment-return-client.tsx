"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CheckCircle2, CircleAlert, LoaderCircle } from "lucide-react";

type Status = "VERIFYING" | "SUCCESS" | "FAILED";
export function PaymentReturnClient({ transactionId, providerStatus, signedIn }: { transactionId: string; providerStatus: string; signedIn: boolean }) {
  const [status, setStatus] = useState<Status>("VERIFYING");
  const [message, setMessage] = useState("Confirming the transaction directly with Flutterwave.");
  useEffect(() => {
    let active = true;
    async function verify() {
      if (!signedIn) { setStatus("FAILED"); setMessage("Sign in with the account used for this purchase to verify and access the order."); return; }
      if (!transactionId || ["cancelled", "failed"].includes(providerStatus.toLowerCase())) { setStatus("FAILED"); setMessage("The payment was not confirmed. Your library has not been changed."); return; }
      try {
        const response = await fetch("/api/payments/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ transactionId }) });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result?.error?.message ?? "The payment could not be verified.");
        if (active) { setStatus("SUCCESS"); setMessage("Your payment is verified and your purchased books are now in your library."); }
      } catch (error) { if (active) { setStatus("FAILED"); setMessage(error instanceof Error ? error.message : "The payment could not be verified."); } }
    }
    void verify();
    return () => { active = false; };
  }, [transactionId, providerStatus, signedIn]);
  return <main className="payment-return-page"><section className="payment-return-card">
    {status === "VERIFYING" ? <span className="payment-return-icon"><LoaderCircle className="spin" size={30}/></span> : status === "SUCCESS" ? <span className="payment-return-icon payment-return-success"><CheckCircle2 size={30}/></span> : <span className="payment-return-icon payment-return-error"><CircleAlert size={30}/></span>}
    <div className="eyebrow">{status === "VERIFYING" ? "One moment" : status === "SUCCESS" ? "Purchase complete" : "Payment not confirmed"}</div>
    <h1>{status === "VERIFYING" ? "Verifying your payment" : status === "SUCCESS" ? "Your next chapter awaits." : "Let's check what happened."}</h1>
    <p>{message}</p>
    {status === "SUCCESS" ? <Link href="/library" className="button button-primary">Open my library</Link> : status === "FAILED" ? <div className="payment-return-actions"><Link href="/search" className="button button-primary">Back to bookstore</Link><Link href="/profile/purchases" className="button button-secondary">View purchase history</Link></div> : <small>Do not close this page while verification is in progress.</small>}
  </section></main>;
}
