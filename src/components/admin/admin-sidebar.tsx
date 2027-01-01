"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BookOpen, ChartNoAxesCombined, ChevronLeft, ClipboardList, LayoutDashboard, LibraryBig, LogOut, Menu, MessageSquareText, Settings, ShoppingBag, Users, X, Layers3, PanelsTopLeft, Percent, Megaphone, Star } from "lucide-react";
import { Brand } from "@/components/shared/brand";
import { toast } from "sonner";

const nav = [
  { label: "Workspace", items: [
    { href: "/admin", label: "Overview", icon: LayoutDashboard },
    { href: "/admin/analytics", label: "Analytics", icon: ChartNoAxesCombined },
  ] },
  { label: "Publishing", items: [
    { href: "/admin/books", label: "Books", icon: BookOpen },
    { href: "/admin/collections", label: "Collections", icon: LibraryBig },
    { href: "/admin/quotes", label: "Quotes", icon: MessageSquareText },
    { href: "/admin/bundles", label: "Bundles", icon: Layers3 },
  ] },
  { label: "Commerce & readers", items: [
    { href: "/admin/orders", label: "Orders", icon: ShoppingBag },
    { href: "/admin/customers", label: "Readers", icon: Users },
    { href: "/admin/reviews", label: "Reviews", icon: Star },
    { href: "/admin/discounts", label: "Discounts", icon: Percent },
    { href: "/admin/announcements", label: "Announcements", icon: Megaphone },
  ] },
  { label: "Website", items: [
    { href: "/admin/site-content", label: "Website content", icon: PanelsTopLeft },
  ] },
  { label: "System", items: [
    { href: "/admin/activity", label: "Activity log", icon: ClipboardList },
    { href: "/admin/settings", label: "Settings", icon: Settings },
  ] },
];

export function AdminSidebar({ user }: { user: { firstName: string; lastName: string; email: string } }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  async function logout() {
    const response = await fetch("/api/auth/logout", { method: "POST" });
    if (!response.ok) {
      toast.error("Unable to sign out.");
      return;
    }
    toast.success("Signed out.");
    router.replace("/");
    router.refresh();
  }

  return (
    <>
      <button
        type="button"
        className="admin-mobile-toggle"
        onClick={() => setOpen(true)}
        aria-label="Open admin navigation"
        aria-controls="admin-sidebar"
        aria-expanded={open}
      >
        <Menu size={20} />
      </button>
      {open && (
        <button
          type="button"
          className="admin-backdrop"
          onClick={() => setOpen(false)}
          aria-label="Close navigation"
        />
      )}
      <aside id="admin-sidebar" className={`admin-sidebar ${open ? "admin-sidebar-open" : ""}`} aria-label="Admin navigation">
        <div className="admin-brand">
          <Brand />
          <button type="button" className="admin-mobile-close" onClick={() => setOpen(false)} aria-label="Close navigation">
            <X size={18} />
          </button>
        </div>

        <div className="admin-sidebar-scroll">
          <div className="admin-sidebar-caption">PUBLISHING STUDIO</div>
          {nav.map((group) => (
            <div className="admin-nav-group" key={group.label}>
              <div className="admin-nav-label">{group.label}</div>
              <nav className="admin-nav" aria-label={group.label}>
                {group.items.map((item) => {
                  const active = item.href === "/admin"
                    ? pathname === "/admin"
                    : pathname === item.href || pathname.startsWith(item.href + "/");
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpen(false)}
                      className={active ? "active" : ""}
                      aria-current={active ? "page" : undefined}
                    >
                      <Icon size={17} />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>
          ))}
        </div>

        <div className="admin-side-bottom">
          <div className="admin-side-avatar">{user.firstName.slice(0, 1)}{user.lastName.slice(0, 1)}</div>
          <div className="admin-side-identity">
            <span>{user.firstName} {user.lastName}</span>
            <small>Administrator</small>
          </div>
          <button type="button" onClick={logout} aria-label="Sign out">
            <LogOut size={16} />
          </button>
        </div>
        <Link href="/" className="admin-store-link">
          <ChevronLeft size={14} /> View bookstore
        </Link>
      </aside>
    </>
  );
}
