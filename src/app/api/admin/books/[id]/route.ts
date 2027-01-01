import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { Prisma } from "@/generated/prisma/client";
import { requireAdminApi } from "@/lib/auth/session";
import { bookCreateSchema } from "@/lib/validation/schemas";
import { assertSameOrigin } from "@/lib/security/origin";
import { AppError, apiError } from "@/lib/security/errors";
import { writeAudit } from "@/lib/services/audit";

export const runtime = "nodejs";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdminApi();
    const { id } = await context.params;
    const body = bookCreateSchema.partial().parse(await request.json());
    const existing = await prisma.book.findUnique({ where: { id }, include: { files: true } });
    if (!existing) throw new AppError("NOT_FOUND", "Book not found.", 404);
    if (body.status === "PUBLISHED") {
      const hasFullFile = existing.files.some((file) => file.kind === "FULL_PDF" || file.kind === "FULL_EPUB")
        || (await prisma.bookFile.count({ where: { bookId: id, kind: { in: ["FULL_PDF", "FULL_EPUB"] } } })) > 0;
      if (!hasFullFile || !(body.coverImageUrl ?? existing.coverImageUrl)) {
        throw new AppError("BOOK_NOT_READY", "A cover and at least one full PDF or EPUB file are required before publishing.", 409);
      }
    }
    const { categoryIds, genreIds, ...bookFields } = body;
    const updateData: Prisma.BookUpdateInput = { ...bookFields };
    if (body.status === "PUBLISHED" && !existing.publishedAt) updateData.publishedAt = new Date();
    if (body.status === "ARCHIVED") updateData.archivedAt = new Date();
    else if (body.status === "DRAFT" || body.status === "PUBLISHED") updateData.archivedAt = null;
    await prisma.$transaction(async (tx) => {
      await tx.book.update({ where: { id }, data: updateData });
      if (categoryIds) {
        await tx.bookCategory.deleteMany({ where: { bookId: id } });
        if (categoryIds.length) await tx.bookCategory.createMany({ data: categoryIds.map((categoryId) => ({ bookId: id, categoryId })) });
      }
      if (genreIds) {
        await tx.bookGenre.deleteMany({ where: { bookId: id } });
        if (genreIds.length) await tx.bookGenre.createMany({ data: genreIds.map((genreId) => ({ bookId: id, genreId })) });
      }
    });
    await writeAudit({ actorId: admin.id, action: "BOOK_UPDATED", entityType: "Book", entityId: id, metadata: { fields: Object.keys(body) }, ip: request.headers.get("x-forwarded-for") });
    return NextResponse.json({ data: { id, message: "Book updated." } });
  } catch (error) { return apiError(error); }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdminApi();
    const { id } = await context.params;
    await prisma.book.update({ where: { id }, data: { status: "ARCHIVED", archivedAt: new Date(), isFeatured: false } });
    await writeAudit({ actorId: admin.id, action: "BOOK_ARCHIVED", entityType: "Book", entityId: id, ip: request.headers.get("x-forwarded-for") });
    return NextResponse.json({ data: { message: "Book archived." } });
  } catch (error) { return apiError(error); }
}
