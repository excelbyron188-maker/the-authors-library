import { notFound } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { BundleEditor } from "@/components/admin/bundle-editor";
export default async function EditBundlePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [bundle, books] = await Promise.all([
    prisma.bundle.findUnique({ where: { id }, include: { books: { orderBy: { sortOrder: "asc" }, select: { bookId: true } } } }),
    prisma.book.findMany({ orderBy: { title: "asc" }, select: { id: true, title: true, slug: true, authorName: true, coverImageUrl: true, currency: true, status: true } }),
  ]);
  if (!bundle) notFound();
  const allBooks = new Map(books.map((item) => [item.id, item]));
  const selectedBooks = bundle.books.map((item) => allBooks.get(item.bookId)).filter((item): item is NonNullable<typeof item> => Boolean(item));
  const completeBooks = [...selectedBooks, ...books.filter((item) => !selectedBooks.some((selected) => selected.id === item.id))];
  return <><div className="admin-page-head"><div><div className="admin-eyebrow">PUBLISHING / BUNDLES</div><h1 className="admin-page-title">Edit bundle.</h1><p className="admin-page-copy">Changes to a published bundle affect future purchases. Existing orders keep their original snapshots.</p></div></div><BundleEditor books={completeBooks} initial={{ id: bundle.id, coverImageUrl: bundle.coverImageUrl, name: bundle.name, slug: bundle.slug, description: bundle.description, price: bundle.price.toString(), currency: bundle.currency, status: bundle.status, bookIds: bundle.books.map((item) => item.bookId) }}/></>;
}
