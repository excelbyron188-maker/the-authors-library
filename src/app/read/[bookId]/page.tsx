import { redirect, notFound } from "next/navigation";
import { getSessionUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { ReaderClient } from "@/components/reader/reader-client";
export default async function ReadPage({ params }: { params: Promise<{ bookId: string }> }) {
  const user = await getSessionUser(); if (!user || !user.emailVerifiedAt) redirect("/login?next=%2Flibrary");
  const { bookId } = await params;
  const [book, entitlement, progress] = await Promise.all([
    prisma.book.findUnique({ where: { id: bookId }, select: { id: true, title: true, authorName: true, coverImageUrl: true, files: { where: { kind: { in: ["FULL_PDF", "FULL_EPUB"] } }, select: { kind: true } } } }),
    user.role === "ADMIN" ? Promise.resolve(true) : prisma.bookEntitlement.findFirst({ where: { userId: user.id, bookId, revokedAt: null }, select: { id: true } }),
    prisma.readingProgress.findUnique({ where: { userId_bookId: { userId: user.id, bookId } }, select: { position: true, progressPercent: true } }),
  ]);
  if (!book) notFound(); if (!entitlement) redirect(`/books/${(await prisma.book.findUnique({where:{id:bookId},select:{slug:true}}))?.slug ?? ""}`);
  const format = book.files.some((file) => file.kind === "FULL_EPUB") ? "EPUB" : book.files.some((file) => file.kind === "FULL_PDF") ? "PDF" : null;
  if (!format) notFound();
  return <ReaderClient book={{ id: book.id, title: book.title, authorName: book.authorName, coverImageUrl: book.coverImageUrl, format }} initialProgress={progress} />;
}
