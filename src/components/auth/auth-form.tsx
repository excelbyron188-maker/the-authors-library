"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LoaderCircle, ArrowRight, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

type Mode = "login" | "register" | "forgot" | "reset" | "verify";

export function AuthForm({ mode, token = "", next = "/", adminOnly = false }: { mode: Mode; token?: string; next?: string; adminOnly?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [fields, setFields] = useState({ firstName: "", lastName: "", username: "", email: "", password: "", confirmPassword: "", acceptedTerms: false });
  const set = (key: keyof typeof fields, value: string | boolean) => setFields((prev) => ({ ...prev, [key]: value }));
  const titles: Record<Mode, string> = { login: "Welcome back", register: "Create your reading space", forgot: "Reset your password", reset: "Choose a new password", verify: "Verify your email" };
  const descriptions: Record<Mode, string> = {
    login: "Sign in to return to your library and continue where you left off.",
    register: "One account for your books, reading progress and saved ideas.",
    forgot: "Enter your account email. We will send a secure reset link if it exists.",
    reset: "Use a strong password you have not used elsewhere.",
    verify: "Confirm your email address to unlock your reader account.",
  };
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setSuccess("");
    if (mode === "register" && fields.password !== fields.confirmPassword) { setError("Your passwords do not match."); return; }
    if (mode === "register" && !fields.acceptedTerms) { setError("Please accept the terms to create an account."); return; }
    setBusy(true);
    const routes: Record<Mode, string> = { login: "/api/auth/login", register: "/api/auth/register", forgot: "/api/auth/forgot-password", reset: "/api/auth/reset-password", verify: "/api/auth/verify" };
    let body: Record<string, unknown>;
    if (mode === "login") body = { email: fields.email, password: fields.password };
    else if (mode === "register") body = { firstName: fields.firstName, lastName: fields.lastName, username: fields.username, email: fields.email, password: fields.password, acceptedTerms: fields.acceptedTerms };
    else if (mode === "forgot") body = { email: fields.email };
    else if (mode === "reset") body = { token, password: fields.password };
    else body = { token };
    try {
      const response = await fetch(routes[mode], { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload?.error?.message ?? "Something went wrong. Please try again.");
      if (mode === "login") {
        const role = payload?.data?.user?.role;
        if (adminOnly && role !== "ADMIN") {
          await fetch("/api/auth/logout", { method: "POST" });
          throw new Error("This sign-in is reserved for the author administrator.");
        }
        const destination = role === "ADMIN" ? "/admin" : (next.startsWith("/") && !next.startsWith("//") ? next : "/");
        toast.success("You are signed in."); router.replace(destination); router.refresh(); return;
      }
      const message = mode === "register" ? "Your account is ready. Check your email for the verification link." : mode === "forgot" ? "If that address belongs to an account, a reset link is on its way." : mode === "reset" ? "Your password has been updated. You can now sign in." : "Your email is verified. You can now sign in.";
      setSuccess(message); toast.success(mode === "verify" || mode === "reset" ? "All set" : "Request received");
      if (mode === "reset" || mode === "verify") setTimeout(() => router.replace("/login"), 1100);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Something went wrong."); }
    finally { setBusy(false); }
  }
  return <div className="auth-page"><div className="auth-card">
    <div className="auth-emblem"><ShieldCheck size={18} /></div>
    <div className="eyebrow">A quieter place to read</div>
    <h1 className="auth-title">{titles[mode]}</h1>
    <p className="auth-copy">{descriptions[mode]}</p>
    {error && <div className="alert alert-error" role="alert">{error}</div>}
    {success && <div className="alert alert-success" role="status">{success}</div>}
    <form onSubmit={submit}>
      {mode === "register" && <div className="auth-two-col">
        <div className="form-field"><label htmlFor="firstName">First name</label><input className="input" id="firstName" autoComplete="given-name" required value={fields.firstName} onChange={(e) => set("firstName", e.target.value)} /></div>
        <div className="form-field"><label htmlFor="lastName">Last name</label><input className="input" id="lastName" autoComplete="family-name" required value={fields.lastName} onChange={(e) => set("lastName", e.target.value)} /></div>
        <div className="form-field auth-full"><label htmlFor="username">Username</label><input className="input" id="username" autoComplete="username" minLength={3} maxLength={40} required value={fields.username} onChange={(e) => set("username", e.target.value)} /><span className="form-hint">Letters, numbers and underscores.</span></div>
      </div>}
      {(mode === "login" || mode === "register" || mode === "forgot") && <div className="form-field"><label htmlFor="email">Email address</label><input className="input" type="email" id="email" autoComplete="email" required value={fields.email} onChange={(e) => set("email", e.target.value)} /></div>}
      {(mode === "login" || mode === "register" || mode === "reset") && <div className="form-field"><label htmlFor="password">{mode === "login" ? "Password" : "Password"}</label><input className="input" type="password" id="password" autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={mode === "login" ? 1 : 12} maxLength={72} required value={fields.password} onChange={(e) => set("password", e.target.value)} />{mode !== "login" && <span className="form-hint">At least 12 characters. Use a mix of words, letters and numbers.</span>}</div>}
      {mode === "register" && <>
        <div className="form-field"><label htmlFor="confirmPassword">Confirm password</label><input className="input" type="password" id="confirmPassword" autoComplete="new-password" minLength={12} maxLength={72} required value={fields.confirmPassword} onChange={(e) => set("confirmPassword", e.target.value)} /></div>
        <label className="terms-check"><input type="checkbox" checked={fields.acceptedTerms} onChange={(e) => set("acceptedTerms", e.target.checked)} /> <span>I agree to the <Link href="/terms">Terms</Link> and <Link href="/privacy">Privacy Policy</Link>.</span></label>
      </>}
      <button type="submit" className="button button-primary auth-submit" disabled={busy || Boolean(success)}>{busy ? <><LoaderCircle size={16} className="spin" /> Please wait</> : <>{mode === "login" ? "Sign in" : mode === "register" ? "Create account" : mode === "forgot" ? "Send reset link" : mode === "reset" ? "Update password" : "Verify email"} <ArrowRight size={15} /></>}</button>
    </form>
    <div className="auth-foot">
      {mode === "login" && <>New here? <Link href="/register">Create an account</Link><div className="auth-extra"><Link href="/forgot-password">Forgot password?</Link></div></>}
      {mode === "register" && <>Already have an account? <Link href="/login">Sign in</Link></>}
      {mode === "forgot" && <><Link href="/login">Back to sign in</Link></>}
      {(mode === "reset" || mode === "verify") && <Link href="/login">Return to sign in</Link>}
    </div>
  </div></div>;
}
