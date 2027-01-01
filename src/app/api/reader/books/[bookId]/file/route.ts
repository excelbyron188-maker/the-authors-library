import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getSessionUser } from "@/lib/auth/session";
import { signedDownloadUrl } from "@/lib/media/cloudinary";
import { AppError, apiError } from "@/lib/security/errors";

export const runtime = "nodejs";

export async function GET(request: Request, context: { params: Promise<{ bookId: string }> }) {
  try {
    const { bookId } = await context.params;
    const params = new URL(request.url).searchParams;
    const mode = params.get("kind") === "preview" ? "preview" : "full";
    const user = await getSessionUser();
    const book = await prisma.book.findUnique({ where: { id: bookId }, select: { id: true, status: true, allowPreview: true } });
    if (!book || book.status === "ARCHIVED") throw new AppError("NOT_FOUND", "Book file not found.", 404);

    let fileKind: "FULL_PDF" | "FULL_EPUB" | "PREVIEW_PDF" | "PREVIEW_EPUB";
    if (mode === "preview") {
      if (book.status !== "PUBLISHED" || !book.allowPreview) throw new AppError("PREVIEW_UNAVAILABLE", "Preview is not available.", 404);
      const requested = params.get("format");
      if (requested === "epub") fileKind = "PREVIEW_EPUB";
      else if (requested === "pdf") fileKind = "PREVIEW_PDF";
      else fileKind = "PREVIEW_EPUB";
    } else {
      if (!user || user.status !== "ACTIVE" || (!user.emailVerifiedAt && user.role !== "ADMIN")) throw new AppError("UNAUTHENTICATED", "Sign in to access this book.", 401);
      const entitlement = user.role === "ADMIN" ? true : await prisma.bookEntitlement.findFirst({ where: { userId: user.id, bookId, revokedAt: null }, select: { id: true } });
      if (!entitlement) throw new AppError("BOOK_ACCESS_DENIED", "Purchase this book to access the full file.", 403);
      fileKind = params.get("format") === "epub" ? "FULL_EPUB" : "FULL_PDF";
    }

    let file = await prisma.bookFile.findUnique({ where: { bookId_kind: { bookId, kind: fileKind } } });
    if (mode === "preview" && !file) {
      const fallbackKind = fileKind === "PREVIEW_EPUB" ? "PREVIEW_PDF" : "PREVIEW_EPUB";
      file = await prisma.bookFile.findUnique({ where: { bookId_kind: { bookId, kind: fallbackKind } } });
    }
    if (!file || file.resourceType !== "RAW" || file.deliveryType !== "AUTHENTICATED") {
      throw new AppError("FILE_NOT_AVAILABLE", "The requested reading file is not available.", 404);
    }
    const signedUrl = signedDownloadUrl(file.publicId, file.format);
    return NextResponse.redirect(signedUrl, { headers: { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" } });
  } catch (error) { return apiError(error); }
}
