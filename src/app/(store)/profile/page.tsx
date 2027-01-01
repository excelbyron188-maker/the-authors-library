import Link from "next/link";
import { redirect } from "next/navigation";
import { UserRound, Library, ReceiptText, Settings, ShieldCheck } from "lucide-react";
import { getSessionUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { ProfileActions } from "@/components/store/profile-actions";
export default async function ProfilePage() {
  const user = await getSessionUser(); if (!user) redirect("/login?next=%2Fprofile");
  const [orders, sessions] = await Promise.all([
    prisma.order.count({ where: { userId: user.id, status: "PAID" } }),
    prisma.readingSession.count({ where: { userId: user.id } }),
  ]);
  return <><section className="page-hero"><div className="container"><div className="breadcrumbs">Account <span>·</span> Profile</div><h1 className="page-title">Your reading space.</h1><p className="page-copy">A home for your details, purchases and preferences.</p></div></section><section className="section"><div className="container profile-layout"><aside className="profile-card"><div className="profile-avatar"><UserRound size={26}/></div><h2>{user.firstName} {user.lastName}</h2><p>{user.email}</p><span className="status-pill status-positive"><ShieldCheck size={13}/> {user.emailVerifiedAt ? "Verified account" : "Email not verified"}</span><div className="profile-stats"><div><strong>{orders}</strong><span>Purchases</span></div><div><strong>{sessions}</strong><span>Reading sessions</span></div></div></aside><div className="profile-links"><Link href="/library" className="profile-link-card"><Library/><span><strong>My library</strong><small>Books you own and your reading progress</small></span></Link><Link href="/profile/purchases" className="profile-link-card"><ReceiptText/><span><strong>Purchase history</strong><small>Orders, transaction status and receipts</small></span></Link><Link href="/profile/settings" className="profile-link-card"><Settings/><span><strong>Account settings</strong><small>Personal details and reading preferences</small></span></Link>{user.role === "ADMIN" && <Link href="/admin" className="profile-link-card"><ShieldCheck/><span><strong>Publishing studio</strong><small>Manage your digital publishing platform</small></span></Link>}<ProfileActions /></div></div></section></>;
}
