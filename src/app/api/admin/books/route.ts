import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireAdminApi } from "@/lib/auth/session";
import { bookCreateSchema } from "@/lib/validation/schemas";
import { assertSameOrigin } from "@/lib/security/origin";
import { AppError, apiError } from "@/lib/security/errors";
import { writeAudit } from "@/lib/services/audit";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    await requireAdminApi();
    const params = new URL(request.url).searchParams;
    const page = Math.max(1, Number(params.get("page") ?? 1) || 1);
    const pageSize = Math.min(50, Math.max(1, Number(params.get("pageSize") ?? 20) || 20));
    const q = params.get("q")?.trim().slice(0, 100);
    const [items, total] = await prisma.$transaction([
      prisma.book.findMany({
        where: q ? { OR: [{ title: { contains: q, mode: "insensitive" } }, { slug: { contains: q, mode: "insensitive" } }] } : {},
        orderBy: { updatedAt: "desc" }, skip: (page - 1) * pageSize, take: pageSize,
        include: { categories: { include: { category: true } }, genres: { include: { genre: true } }, files: true },
      }),
      prisma.book.count({ where: q ? { OR: [{ title: { contains: q, mode: "insensitive" } }, { slug: { contains: q, mode: "insensitive" } }] } : {} }),
    ]);
    return NextResponse.json({ data: { items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) } }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) { return apiError(error); }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdminApi();
    const body = bookCreateSchema.parse(await request.json());
    if (body.status === "PUBLISHED") {
      throw new AppError("PUBLISH_AFTER_UPLOAD", "Create the draft first, upload a full book file, then publish it.", 409);
    }
    const book = await prisma.book.create({
      data: {
        title: body.title,
        slug: body.slug,
        subtitle: body.subtitle ?? null,
        description: body.description,
        authorName: body.authorName ?? process.env.NEXT_PUBLIC_AUTHOR_NAME ?? "The Author",
        price: body.price,
        currency: body.currency,
        coverImageUrl: body.coverImageUrl ?? null,
        coverPublicId: body.coverPublicId ?? null,
        allowPreview: body.allowPreview,
        isFeatured: body.isFeatured,
        categories: { create: body.categoryIds.map((categoryId) => ({ category: { connect: { id: categoryId } } })) },
        genres: { create: body.genreIds.map((genreId) => ({ genre: { connect: { id: genreId } } })) },
      },
      select: { id: true, slug: true, title: true, status: true, createdAt: true },
    });
    await writeAudit({ actorId: admin.id, action: "BOOK_CREATED", entityType: "Book", entityId: book.id, ip: request.headers.get("x-forwarded-for") });
    return NextResponse.json({ data: book }, { status: 201 });
  } catch (error) { return apiError(error); }
}
