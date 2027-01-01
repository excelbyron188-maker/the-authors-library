import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireUser } from "@/lib/auth/session";
import { progressSchema } from "@/lib/validation/schemas";
import { assertSameOrigin } from "@/lib/security/origin";
import { AppError, apiError } from "@/lib/security/errors";

function dayKey(timezone: string) {
  const formatted = new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  return new Date(`${formatted}T00:00:00.000Z`);
}

function dayDifference(left: Date, right: Date) {
  return Math.round((left.getTime() - right.getTime()) / 86_400_000);
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    const body = progressSchema.parse(await request.json());
    const entitlement = user.role === "ADMIN" ? true : await prisma.bookEntitlement.findFirst({ where: { userId: user.id, bookId: body.bookId, revokedAt: null }, select: { id: true } });
    if (!entitlement) throw new AppError("BOOK_ACCESS_DENIED", "You do not own this book.", 403);

    const now = new Date();
    let creditedReadingActivity = false;
    await prisma.$transaction(async (tx) => {
      const session = await tx.readingSession.findFirst({ where: { id: body.sessionId, userId: user.id, bookId: body.bookId, endedAt: null } });
      if (!session) throw new AppError("READING_SESSION_INVALID", "Reading session is no longer active.", 409);
      if (body.active) {
        await tx.readingProgress.upsert({
          where: { userId_bookId: { userId: user.id, bookId: body.bookId } },
          create: { userId: user.id, bookId: body.bookId, position: body.position, progressPercent: body.progressPercent, lastReadAt: now, completedAt: body.progressPercent >= 100 ? now : null },
          update: { position: body.position, progressPercent: body.progressPercent, lastReadAt: now, completedAt: body.progressPercent >= 100 ? now : null },
        });
        await tx.libraryItem.updateMany({ where: { userId: user.id, bookId: body.bookId }, data: { lastOpenedAt: now } });
      }

      {
        const lastHeartbeat = session.lastHeartbeatAt ?? session.startedAt;
        const elapsed = Math.min(60, Math.max(0, Math.floor((now.getTime() - lastHeartbeat.getTime()) / 1000)));
        const creditedElapsed = body.active ? elapsed : 0;
        const nextSeconds = session.secondsRead + creditedElapsed;
        const shouldCredit = body.active && nextSeconds >= 60 && !session.activityCreditedAt;
        const changed = await tx.readingSession.updateMany({
          where: { id: session.id, lastHeartbeatAt: session.lastHeartbeatAt, endedAt: null },
          data: {
            secondsRead: { increment: creditedElapsed },
            lastHeartbeatAt: now,
            lastPosition: body.position,
            ...(shouldCredit ? { activityCreditedAt: now } : {}),
          },
        });
        if (changed.count !== 1) throw new AppError("READING_SESSION_STALE", "Reading session was updated elsewhere. Retry your progress save.", 409);

        if (shouldCredit) {
          const today = dayKey(user.timezone);
          const streak = await tx.readingStreak.findUnique({ where: { userId: user.id } });
          let currentStreak = 1;
          let longestStreak = streak?.longestStreak ?? 0;
          if (streak?.lastActivityDate) {
            const difference = dayDifference(today, streak.lastActivityDate);
            currentStreak = difference === 0 ? streak.currentStreak : difference === 1 ? streak.currentStreak + 1 : 1;
          }
          longestStreak = Math.max(longestStreak, currentStreak);
          await tx.readingStreak.upsert({
            where: { userId: user.id },
            create: { userId: user.id, currentStreak, longestStreak, lastActivityDate: today, totalSecondsRead: BigInt(elapsed) },
            update: { currentStreak, longestStreak, lastActivityDate: today, totalSecondsRead: { increment: BigInt(elapsed) } },
          });
          creditedReadingActivity = true;
        } else if (creditedElapsed > 0) {
          await tx.readingStreak.upsert({
            where: { userId: user.id },
            create: { userId: user.id, totalSecondsRead: BigInt(elapsed) },
            update: { totalSecondsRead: { increment: BigInt(elapsed) } },
          });
        }
      }
    });
    return NextResponse.json({ data: { saved: true, creditedReadingActivity } }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) { return apiError(error); }
}
