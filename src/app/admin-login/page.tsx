import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";
export const metadata: Metadata = { title: "Author sign in" };
export default function AdminLoginPage() { return <div className="admin-auth-wrap"><div className="admin-auth-intro"><span className="eyebrow">Private publishing studio</span><h1>Everything your<br/><em>books are becoming.</em></h1><p>Sign in to manage your catalogue, collections, readers and publishing business.</p></div><div className="admin-auth-form"><AuthForm mode="login" next="/admin" adminOnly /></div></div>; }
