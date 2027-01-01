"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, Compass, Heart, Library, LogOut, Search, UserRound } from "lucide-react";
import { Brand } from "@/components/shared/brand";
import { toast } from "sonner";

type User = { firstName: string; role: "READER" | "ADMIN" } | null;

export function StoreHeader({ user }: { user: User }) {
  const pathname = usePathname();
  const router = useRouter();
  const links = [
    { href: "/", label: "Discover" },
    { href: "/search", label: "Explore books" },
    { href: "/collections", label: "Collections" },
    { href: "/bundles", label: "Bundles" },
    { href: "/quotes", label: "Quotes" },
    { href: "/announcements", label: "Author notes" },
  ];
  async function logout() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      toast.success("You have signed out.");
      router.refresh();
    } catch { toast.error("Unable to sign out. Please try again."); }
  }
  return (
    <>
      <header className="store-header">
        <div className="store-header-inner">
          <Brand />
          <nav className="store-nav" aria-label="Main navigation">
            {links.map((link) => <Link key={link.href} href={link.href} className={pathname === link.href ? "active" : ""}>{link.label}</Link>)}
          </nav>
          <div className="header-actions">
            <Link href="/search" className="icon-button" aria-label="Search books"><Search size={18} /></Link>
            {user ? (
              <>
                <Link href="/notifications" className="icon-button desktop-only" aria-label="Notifications"><Bell size={17}/></Link>
                <Link href="/wishlist" className="icon-button desktop-only" aria-label="Wishlist"><Heart size={17}/></Link>
                <Link href="/library" className="button button-primary button-small desktop-only"><Library size={15} /> My library</Link>
                {user.role === "ADMIN" && <Link href="/admin" className="button button-secondary button-small desktop-only">Studio</Link>}
                <button type="button" className="icon-button desktop-only" aria-label="Sign out" onClick={logout}><LogOut size={16} /></button>
              </>
            ) : <Link href="/login" className="button button-primary button-small desktop-only"><UserRound size={15} /> Sign in</Link>}
          </div>
        </div>
      </header>
      <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
        <Link href="/" className={pathname === "/" ? "active" : ""}><Compass size={19} /><span>Discover</span></Link>
        <Link href="/search" className={pathname === "/search" ? "active" : ""}><Search size={19} /><span>Explore</span></Link>
        <Link href="/library" className={pathname.startsWith("/library") ? "active" : ""}><Library size={19} /><span>Library</span></Link>
        <Link href={user ? "/profile" : "/login"} className={pathname.startsWith("/profile") ? "active" : ""}><UserRound size={19} /><span>Profile</span></Link>
      </nav>
    </>
  );
}
