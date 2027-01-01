import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";
export const metadata: Metadata = { title: "Reset password" };
export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) { const { token = "" } = await searchParams; return token ? <AuthForm mode="reset" token={token} /> : <div className="auth-page"><div className="auth-card"><h1 className="auth-title">Reset link unavailable</h1><p className="auth-copy">Open the full password-reset link from your email or request a new one.</p><a className="button button-primary" href="/forgot-password">Request a reset link</a></div></div>; }
