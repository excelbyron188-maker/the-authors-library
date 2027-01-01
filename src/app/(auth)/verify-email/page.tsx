import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";
export const metadata: Metadata = { title: "Verify email" };
export default async function VerifyEmailPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) { const { token = "" } = await searchParams; return token ? <AuthForm mode="verify" token={token} /> : <div className="auth-page"><div className="auth-card"><h1 className="auth-title">Verification link unavailable</h1><p className="auth-copy">Open the full verification link from your email.</p><a className="button button-primary" href="/login">Go to sign in</a></div></div>; }
