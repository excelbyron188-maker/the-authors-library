import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireAdminApi } from "@/lib/auth/session";
import { assertSameOrigin } from "@/lib/security/origin";
import { AppError, apiError } from "@/lib/security/errors";
import { writeAudit } from "@/lib/services/audit";

const schema = z.object({
  name: z.string().trim().min(2).max(160),
  slug: z.string().trim().min(2).max(180).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: z.string().trim().min(20).max(6000),
  price: z.coerce.number().positive().max(1_000_000),
  currency: z.string().trim().length(3).transform((v) => v.toUpperCase()),
  bookIds: z.array(z.string().min(1)).min(1).max(50),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).default("DRAFT"),
});

export async function GET() {
  try {
    await requireAdminApi();
    const items = await prisma.bundle.findMany({ orderBy: { updatedAt: "desc" }, take: 150, include: { books: { orderBy: { sortOrder: "asc" }, include: { book: { select: { id: true, title: true, status: true, coverImageUrl: true } } } }, _count: { select: { orderItems: true } } } });
    return NextResponse.json({ data: items.map((item) => ({ ...item, price: item.price.toString() })) }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) { return apiError(error); }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdminApi();
    const body = schema.parse(await request.json());
    if (new Set(body.bookIds).size !== body.bookIds.length) throw new AppError("DUPLICATE_BOOKS", "A bundle cannot contain the same book twice.");
    const [publishedCount, currencies] = await Promise.all([
      prisma.book.count({ where: { id: { in: body.bookIds }, status: "PUBLISHED" } }),
      prisma.book.findMany({ where: { id: { in: body.bookIds }, status: "PUBLISHED" }, select: { currency: true } }),
    ]);
    if (publishedCount !== body.bookIds.length) throw new AppError("INVALID_BOOK_SELECTION", "Bundles can contain published books only.");
    if (currencies.some((item) => item.currency !== body.currency)) throw new AppError("CURRENCY_MISMATCH", "All books in a bundle must use the bundle currency.");
    const item = await prisma.bundle.create({ data: {
      name: body.name, slug: body.slug, description: body.description, price: body.price, currency: body.currency,
      status: body.status, ...(body.status === "PUBLISHED" ? { publishedAt: new Date() } : {}),
      books: { create: body.bookIds.map((bookId, sortOrder) => ({ bookId, sortOrder })) },
    } });
    await writeAudit({ actorId: admin.id, action: "BUNDLE_CREATED", entityType: "Bundle", entityId: item.id, ip: request.headers.get("x-forwarded-for") });
    return NextResponse.json({ data: { ...item, price: item.price.toString() } }, { status: 201 });
  } catch (error) { return apiError(error); }
}
