import { StoreHeader } from "@/components/store/store-header";
import { getSessionUser } from "@/lib/auth/session";
import Link from "next/link";

export default async function StoreLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const user = await getSessionUser();
  return (
    <div className="site-shell">
      <StoreHeader user={user ? { firstName: user.firstName, role: user.role } : null} />
      <main className="store-main">{children}</main>
      <footer className="store-footer">
        <div className="container footer-grid">
          <div>
            <strong style={{ color: "var(--midnight)" }}>{process.env.NEXT_PUBLIC_SITE_NAME ?? "The Author's Library"}</strong>
            <div style={{ marginTop: 5 }}>A considered space for stories, insight and ideas.</div>
          </div>
          <div className="footer-links"><Link href="/search">Explore books</Link><Link href="/quotes">Quotes</Link><Link href="/help">Help</Link><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link></div>
          <div>© {new Date().getFullYear()} {process.env.NEXT_PUBLIC_AUTHOR_NAME ?? "The Author"}</div>
        </div>
        <div className="footer-admin-link"><Link href="/admin-login" aria-label="Administrator sign in">Admin</Link></div>
      </footer>
    </div>
  );
}
