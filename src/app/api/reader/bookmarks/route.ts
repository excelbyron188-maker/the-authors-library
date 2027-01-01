import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireUser } from "@/lib/auth/session";
import { assertSameOrigin } from "@/lib/security/origin";
import { AppError, apiError } from "@/lib/security/errors";
const schema = z.object({ bookId: z.string().min(1), position: z.string().min(1).max(500), label: z.string().max(100).optional() });
export async function POST(request: Request) { try { assertSameOrigin(request); const user = await requireUser(); const body = schema.parse(await request.json()); const entitlement = user.role === "ADMIN" ? true : await prisma.bookEntitlement.findFirst({ where: { userId: user.id, bookId: body.bookId, revokedAt: null }, select: { id: true } }); if (!entitlement) throw new AppError("BOOK_ACCESS_DENIED", "You do not own this book.", 403); const item = await prisma.bookmark.upsert({ where: { userId_bookId_position: { userId: user.id, bookId: body.bookId, position: body.position } }, create: { userId: user.id, bookId: body.bookId, position: body.position, label: body.label }, update: { label: body.label } }); return NextResponse.json({ data: item }, { status: 201, headers: { "Cache-Control": "private, no-store" } }); } catch (error) { return apiError(error); } }
