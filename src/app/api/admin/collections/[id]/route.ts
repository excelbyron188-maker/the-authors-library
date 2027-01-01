import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { Prisma } from "@/generated/prisma/client";
import { requireAdminApi } from "@/lib/auth/session";
import { collectionCreateSchema } from "@/lib/validation/schemas";
import { assertSameOrigin } from "@/lib/security/origin";
import { AppError, apiError } from "@/lib/security/errors";
import { writeAudit } from "@/lib/services/audit";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdminApi();
    const { id } = await context.params;
    const body = collectionCreateSchema.partial().parse(await request.json());
    const existing = await prisma.collection.findUnique({ where: { id } });
    if (!existing) throw new AppError("NOT_FOUND", "Collection not found.", 404);
    const type = body.type ?? existing.type;
    const bookIds = body.bookIds;
    if (type === "AUTOMATIC" && bookIds?.length) throw new AppError("AUTOMATIC_MEMBERSHIP", "Automatic collections use rules, not manual book selection.");
    if (type === "AUTOMATIC") { const rule = body.rule ?? existing.rule as { categoryIds?: string[]; genreIds?: string[] } | null; if (!((rule?.categoryIds?.length ?? 0) + (rule?.genreIds?.length ?? 0))) throw new AppError("AUTOMATIC_RULE_REQUIRED", "Select at least one category or genre rule for an automatic collection."); }
    if (body.status === "PUBLISHED" && type === "CURATED") {
      const finalBookCount = bookIds ? bookIds.length : await prisma.collectionBook.count({ where: { collectionId: id, book: { status: "PUBLISHED" } } });
      if (finalBookCount === 0) throw new AppError("EMPTY_COLLECTION", "Add at least one published book before publishing a curated collection.");
    }
    if (bookIds?.length) {
      const publishedCount = await prisma.book.count({ where: { id: { in: bookIds }, status: "PUBLISHED" } });
      if (publishedCount !== new Set(bookIds).size) throw new AppError("INVALID_BOOK_SELECTION", "Collections can contain published books only.");
    }
    const { bookIds: _bookIds, rule, ...collectionFields } = body;
    const data: Prisma.CollectionUpdateInput = { ...collectionFields, ...(rule !== undefined ? { rule: rule === null ? Prisma.DbNull : rule } : {}) };
    if (body.status === "PUBLISHED" && !existing.publishedAt) data.publishedAt = new Date();
    if (body.status === "ARCHIVED") data.archivedAt = new Date();
    await prisma.$transaction(async (tx) => {
      await tx.collection.update({ where: { id }, data });
      if (bookIds) {
        await tx.collectionBook.deleteMany({ where: { collectionId: id } });
        if (bookIds.length && type === "CURATED") {
          await tx.collectionBook.createMany({ data: bookIds.map((bookId, sortOrder) => ({ collectionId: id, bookId, sortOrder })) });
        }
      }
    });
    await writeAudit({ actorId: admin.id, action: "COLLECTION_UPDATED", entityType: "Collection", entityId: id, metadata: { fields: Object.keys(body) }, ip: request.headers.get("x-forwarded-for") });
    return NextResponse.json({ data: { id, message: "Collection updated." } });
  } catch (error) { return apiError(error); }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdminApi();
    const { id } = await context.params;
    await prisma.collection.update({ where: { id }, data: { status: "ARCHIVED", archivedAt: new Date(), isFeatured: false } });
    await writeAudit({ actorId: admin.id, action: "COLLECTION_ARCHIVED", entityType: "Collection", entityId: id, ip: request.headers.get("x-forwarded-for") });
    return NextResponse.json({ data: { message: "Collection archived." } });
  } catch (error) { return apiError(error); }
}
