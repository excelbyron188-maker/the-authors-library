import { notFound } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { PreviewReaderClient } from "@/components/reader/preview-reader-client";

export default async function BookPreviewPage({ params }: { params: Promise<{ bookId: string }> }) {
  const { bookId } = await params;
  const book = await prisma.book.findFirst({
    where: { id: bookId, status: "PUBLISHED", allowPreview: true },
    select: {
      id: true,
      slug: true,
      title: true,
      authorName: true,
      coverImageUrl: true,
      files: { where: { kind: { in: ["PREVIEW_PDF", "PREVIEW_EPUB"] }, deliveryType: "AUTHENTICATED", resourceType: "RAW" }, select: { kind: true } },
    },
  });
  if (!book) notFound();
  const format = book.files.some((file) => file.kind === "PREVIEW_EPUB") ? "EPUB" : book.files.some((file) => file.kind === "PREVIEW_PDF") ? "PDF" : null;
  if (!format) notFound();
  return <PreviewReaderClient book={{ id: book.id, slug: book.slug, title: book.title, authorName: book.authorName, coverImageUrl: book.coverImageUrl }} format={format} />;
}
