import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireUser } from "@/lib/auth/session";
import { assertSameOrigin } from "@/lib/security/origin";
import { AppError, apiError } from "@/lib/security/errors";

const schema = z.object({ bookId: z.string().min(1).max(100), rating: z.number().int().min(1).max(5), title: z.string().trim().max(160).optional().or(z.literal("")), body: z.string().trim().min(20).max(3000) });

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    if (user.role === "ADMIN") throw new AppError("REVIEW_NOT_ALLOWED", "Administrator accounts cannot post reader reviews.", 403);
    const body = schema.parse(await request.json());
    const [entitlement, progress, existing] = await Promise.all([
      prisma.bookEntitlement.findFirst({ where: { userId: user.id, bookId: body.bookId, revokedAt: null }, select: { id: true } }),
      prisma.readingProgress.findUnique({ where: { userId_bookId: { userId: user.id, bookId: body.bookId } }, select: { progressPercent: true } }),
      prisma.review.findUnique({ where: { userId_bookId: { userId: user.id, bookId: body.bookId } }, select: { id: true } }),
    ]);
    if (!entitlement || !progress || progress.progressPercent < 5) throw new AppError("REVIEW_ELIGIBILITY_REQUIRED", "Purchase this book and read at least 5% before reviewing it.", 403);
    if (existing) throw new AppError("REVIEW_ALREADY_EXISTS", "You have already submitted a review for this book.", 409);
    const review = await prisma.review.create({ data: { userId: user.id, bookId: body.bookId, rating: body.rating, title: body.title?.trim() || null, body: body.body, status: "PENDING" } });
    return NextResponse.json({ data: { id: review.id, status: review.status, message: "Thank you. Your review has been sent for moderation." } }, { status: 201, headers: { "Cache-Control": "private, no-store" } });
  } catch (error) { return apiError(error); }
}
