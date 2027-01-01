import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireAdminApi } from "@/lib/auth/session";
import { collectionCreateSchema } from "@/lib/validation/schemas";
import { assertSameOrigin } from "@/lib/security/origin";
import { AppError, apiError } from "@/lib/security/errors";
import { writeAudit } from "@/lib/services/audit";

export async function GET() {
  try {
    await requireAdminApi();
    const items = await prisma.collection.findMany({
      orderBy: [{ displayOrder: "asc" }, { updatedAt: "desc" }],
      include: { _count: { select: { books: true } }, books: { orderBy: { sortOrder: "asc" }, take: 8, include: { book: { select: { id: true, title: true, coverImageUrl: true, status: true } } } } },
    });
    return NextResponse.json({ data: items }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) { return apiError(error); }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdminApi();
    const body = collectionCreateSchema.parse(await request.json());
    if (body.type === "AUTOMATIC" && body.bookIds.length) throw new AppError("AUTOMATIC_MEMBERSHIP", "Automatic collections use rules, not manual book selection.");
    if (body.type === "AUTOMATIC" && !((body.rule?.categoryIds?.length ?? 0) + (body.rule?.genreIds?.length ?? 0))) throw new AppError("AUTOMATIC_RULE_REQUIRED", "Select at least one category or genre rule for an automatic collection.");
    if (body.status === "PUBLISHED" && body.type === "CURATED" && body.bookIds.length === 0) {
      throw new AppError("EMPTY_COLLECTION", "Add at least one book before publishing a curated collection.");
    }
    if (body.bookIds.length) {
      const publishedCount = await prisma.book.count({ where: { id: { in: body.bookIds }, status: "PUBLISHED" } });
      if (publishedCount !== new Set(body.bookIds).size) throw new AppError("INVALID_BOOK_SELECTION", "Collections can contain published books only.");
    }
    const collection = await prisma.$transaction(async (tx) => {
      const created = await tx.collection.create({
        data: {
          name: body.name,
          slug: body.slug,
          description: body.description,
          type: body.type,
          status: body.status,
          ...(body.status === "PUBLISHED" ? { publishedAt: new Date() } : {}),
          ...(body.status === "ARCHIVED" ? { archivedAt: new Date() } : {}),
          coverImageUrl: body.coverImageUrl ?? null,
          coverPublicId: body.coverPublicId ?? null,
          bannerImageUrl: body.bannerImageUrl ?? null,
          isFeatured: body.isFeatured,
          displayOrder: body.displayOrder,
          rule: body.rule ?? undefined,
        },
      });
      if (body.type === "CURATED" && body.bookIds.length) {
        await tx.collectionBook.createMany({ data: body.bookIds.map((bookId, sortOrder) => ({ collectionId: created.id, bookId, sortOrder })) });
      }
      return created;
    });
    await writeAudit({ actorId: admin.id, action: "COLLECTION_CREATED", entityType: "Collection", entityId: collection.id, ip: request.headers.get("x-forwarded-for") });
    return NextResponse.json({ data: collection }, { status: 201 });
  } catch (error) { return apiError(error); }
}
