import { prisma } from "@/lib/db/prisma";
import { BundleEditor } from "@/components/admin/bundle-editor";
export default async function NewBundlePage() {
  const books = await prisma.book.findMany({ where: { status: "PUBLISHED" }, orderBy: { title: "asc" }, select: { id: true, title: true, slug: true, authorName: true, coverImageUrl: true, currency: true, status: true } });
  return <><div className="admin-page-head"><div><div className="admin-eyebrow">PUBLISHING / BUNDLES</div><h1 className="admin-page-title">Create a bundle.</h1><p className="admin-page-copy">Select books, set the offer and preview its publication state.</p></div></div><BundleEditor books={books}/></>;
}
