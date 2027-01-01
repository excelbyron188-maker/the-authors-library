import Link from "next/link";
import { BookOpen, Search } from "lucide-react";

export function EmptyState({ title, description, actionHref, actionLabel, icon = "book" }: {
  title: string; description: string; actionHref?: string; actionLabel?: string; icon?: "book" | "search";
}) {
  const Icon = icon === "search" ? Search : BookOpen;
  return (
    <div className="empty-state">
      <div className="empty-icon"><Icon size={22} /></div>
      <h3 className="empty-title">{title}</h3>
      <p className="empty-copy">{description}</p>
      {actionHref && actionLabel && <Link href={actionHref} className="button button-primary button-small">{actionLabel}</Link>}
    </div>
  );
}
