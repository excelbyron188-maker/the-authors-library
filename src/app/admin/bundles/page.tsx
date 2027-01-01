import Link from "next/link";
import { Plus, Layers3 } from "lucide-react";
import { prisma } from "@/lib/db/prisma";
import { formatMoney } from "@/lib/utils";

export default async function AdminBundlesPage() {
  const bundles = await prisma.bundle.findMany({ orderBy: { updatedAt: "desc" }, take: 100, include: { books: { orderBy: { sortOrder: "asc" }, include: { book: { select: { id: true, title: true, coverImageUrl: true, authorName: true } } } }, _count: { select: { orderItems: true } } } });
  return <><div className="admin-page-head"><div><div className="admin-eyebrow">COMMERCE</div><h1 className="admin-page-title">Book bundles.</h1><p className="admin-page-copy">Package related books into a considered offer and sell them together.</p></div><Link href="/admin/bundles/new" className="button button-primary"><Plus size={16}/> Create bundle</Link></div>
    <div className="admin-collection-grid">{bundles.map((bundle) => <Link key={bundle.id} href={`/admin/bundles/${bundle.id}`} className="admin-collection-card"><div className="admin-collection-art bundle-art"><div className="bundle-cover-stack">{bundle.books.slice(0, 3).map((item) => item.book.coverImageUrl ? <img key={item.book.id} src={item.book.coverImageUrl} alt=""/> : <div key={item.book.id}>{item.book.title.slice(0, 1)}</div>)}</div><strong>{bundle.name}</strong><small>{bundle.books.length} books · {formatMoney(bundle.price.toString(), bundle.currency)}</small></div><div className="admin-collection-foot"><span className={`status-pill status-${bundle.status.toLowerCase()}`}>{bundle.status}</span><span>{bundle._count.orderItems} order lines</span></div></Link>)}
    {bundles.length === 0 && <div className="admin-empty-state"><Layers3 size={27}/><h2>No bundles yet.</h2><p>Combine two or more published titles into a single offer.</p><Link href="/admin/bundles/new" className="button button-primary">Create your first bundle</Link></div>}</div>
  </>;
}
