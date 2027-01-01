import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireUser } from "@/lib/auth/session";
import { assertSameOrigin } from "@/lib/security/origin";
import { apiError } from "@/lib/security/errors";

const schema = z.object({ bookId: z.string().min(1).max(100) });

export async function GET() {
  try {
    const user = await requireUser();
    const items = await prisma.wishlistItem.findMany({
      where: { userId: user.id, book: { status: "PUBLISHED" } },
      orderBy: { createdAt: "desc" },
      select: { id: true, createdAt: true, book: { select: { id: true, slug: true, title: true, authorName: true, coverImageUrl: true, price: true, currency: true, description: true } } },
    });
    return NextResponse.json({ data: items.map((item) => ({ ...item, book: { ...item.book, price: item.book.price.toString() } })) }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) { return apiError(error); }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    const body = schema.parse(await request.json());
    const book = await prisma.book.findFirst({ where: { id: body.bookId, status: "PUBLISHED" }, select: { id: true } });
    if (!book) return NextResponse.json({ error: { code: "BOOK_NOT_FOUND", message: "This book is not available." } }, { status: 404 });
    const item = await prisma.wishlistItem.upsert({ where: { userId_bookId: { userId: user.id, bookId: body.bookId } }, create: { userId: user.id, bookId: body.bookId }, update: {} });
    return NextResponse.json({ data: item }, { status: 201, headers: { "Cache-Control": "private, no-store" } });
  } catch (error) { return apiError(error); }
}

export async function DELETE(request: Request) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    const body = schema.parse(await request.json());
    await prisma.wishlistItem.deleteMany({ where: { userId: user.id, bookId: body.bookId } });
    return NextResponse.json({ data: { saved: false } }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) { return apiError(error); }
}
