import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function SectionHeading({ kicker, title, subtitle, href, linkLabel = "View all" }: {
  kicker: string; title: string; subtitle?: string; href?: string; linkLabel?: string;
}) {
  return (
    <div className="section-heading">
      <div>
        <div className="section-kicker">{kicker}</div>
        <h2 className="section-title">{title}</h2>
        {subtitle && <p className="section-subtitle">{subtitle}</p>}
      </div>
      {href && <Link href={href} className="text-link">{linkLabel} <ArrowRight size={14} /></Link>}
    </div>
  );
}
