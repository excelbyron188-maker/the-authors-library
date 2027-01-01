import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { requireAdminApi } from "@/lib/auth/session";
import { assertSameOrigin } from "@/lib/security/origin";
import { AppError, apiError } from "@/lib/security/errors";
import { writeAudit } from "@/lib/services/audit";

const schema = z.object({
  name: z.string().trim().min(2).max(160).optional(),
  slug: z.string().trim().min(2).max(180).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).optional(),
  description: z.string().trim().min(20).max(6000).optional(),
  price: z.coerce.number().positive().max(1_000_000).optional(),
  currency: z.string().trim().length(3).transform((v) => v.toUpperCase()).optional(),
  bookIds: z.array(z.string().min(1)).min(1).max(50).optional(),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).optional(),
});

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdminApi();
    const { id } = await context.params;
    const body = schema.parse(await request.json());
    const existing = await prisma.bundle.findUnique({ where: { id }, include: { books: { select: { bookId: true, book: { select: { currency: true, status: true } } } } } });
    if (!existing) throw new AppError("NOT_FOUND", "Bundle not found.", 404);
    const bookIds = body.bookIds ?? existing.books.map((item) => item.bookId);
    if (new Set(bookIds).size !== bookIds.length) throw new AppError("DUPLICATE_BOOKS", "A bundle cannot contain the same book twice.");
    if (body.bookIds || body.status === "PUBLISHED" || body.currency) {
      const books = await prisma.book.findMany({ where: { id: { in: bookIds }, status: "PUBLISHED" }, select: { id: true, currency: true } });
      if (books.length !== bookIds.length) throw new AppError("INVALID_BOOK_SELECTION", "Bundles can contain published books only.");
      const currency = body.currency ?? existing.currency;
      if (books.some((item) => item.currency !== currency)) throw new AppError("CURRENCY_MISMATCH", "All books in a bundle must use the bundle currency.");
    }
    const { bookIds: _bookIds, ...fields } = body;
    const data: Prisma.BundleUpdateInput = { ...fields, ...(body.status === "PUBLISHED" && !existing.publishedAt ? { publishedAt: new Date() } : {}), ...(body.status === "ARCHIVED" ? { archivedAt: new Date() } : {}) };
    await prisma.$transaction(async (tx) => {
      await tx.bundle.update({ where: { id }, data });
      if (body.bookIds) {
        await tx.bundleBook.deleteMany({ where: { bundleId: id } });
        await tx.bundleBook.createMany({ data: body.bookIds.map((bookId, sortOrder) => ({ bundleId: id, bookId, sortOrder })) });
      }
    });
    await writeAudit({ actorId: admin.id, action: "BUNDLE_UPDATED", entityType: "Bundle", entityId: id, metadata: { fields: Object.keys(body) }, ip: request.headers.get("x-forwarded-for") });
    return NextResponse.json({ data: { id, updated: true } });
  } catch (error) { return apiError(error); }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdminApi();
    const { id } = await context.params;
    await prisma.bundle.update({ where: { id }, data: { status: "ARCHIVED", archivedAt: new Date() } });
    await writeAudit({ actorId: admin.id, action: "BUNDLE_ARCHIVED", entityType: "Bundle", entityId: id });
    return NextResponse.json({ data: { archived: true } });
  } catch (error) { return apiError(error); }
}
