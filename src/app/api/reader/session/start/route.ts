import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireUser } from "@/lib/auth/session";
import { assertSameOrigin } from "@/lib/security/origin";
import { AppError, apiError } from "@/lib/security/errors";

const schema = z.object({ bookId: z.string().min(1) });

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    const { bookId } = schema.parse(await request.json());
    const entitlement = await prisma.bookEntitlement.findFirst({ where: { userId: user.id, bookId, revokedAt: null }, select: { id: true } });
    if (!entitlement && user.role !== "ADMIN") throw new AppError("BOOK_ACCESS_DENIED", "You do not own this book.", 403);
    const now = new Date();
    const session = await prisma.readingSession.create({ data: { userId: user.id, bookId, startedAt: now, lastHeartbeatAt: now } });
    await prisma.libraryItem.updateMany({ where: { userId: user.id, bookId }, data: { lastOpenedAt: now } });
    return NextResponse.json({ data: { sessionId: session.id, startedAt: session.startedAt } }, { status: 201, headers: { "Cache-Control": "private, no-store" } });
  } catch (error) { return apiError(error); }
}
