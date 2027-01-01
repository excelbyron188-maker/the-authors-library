import Link from "next/link";
import { BookOpen } from "lucide-react";

export function Brand({ dark = false }: { dark?: boolean }) {
  return (
    <Link href="/" className="brand-lockup" aria-label="Go to bookstore home">
      <span className="brand-mark"><BookOpen size={19} strokeWidth={1.8} /></span>
      <span>
        <span className="brand-name" style={dark ? { color: "#fff" } : undefined}>{process.env.NEXT_PUBLIC_SITE_NAME ?? "The Author's Library"}</span>
        <span className="brand-subtitle" style={dark ? { color: "#91a5b2" } : undefined}>A world of ideas</span>
      </span>
    </Link>
  );
}
