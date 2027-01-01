import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireUser } from "@/lib/auth/session";
import { apiError } from "@/lib/security/errors";

export async function GET() {
  try {
    const user = await requireUser();
    const items = await prisma.libraryItem.findMany({
      where: { userId: user.id, book: { entitlements: { some: { userId: user.id, revokedAt: null } } } },
      orderBy: [{ lastOpenedAt: "desc" }, { acquiredAt: "desc" }],
      include: {
        book: { select: { id: true, slug: true, title: true, subtitle: true, authorName: true, coverImageUrl: true, status: true } },
      },
    });
    const progress = await prisma.readingProgress.findMany({ where: { userId: user.id }, select: { bookId: true, progressPercent: true, lastReadAt: true, completedAt: true } });
    const progressByBook = new Map(progress.map((item) => [item.bookId, item]));
    return NextResponse.json({ data: { items: items.map((item) => ({ ...item, progress: progressByBook.get(item.bookId) ?? null })) } }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) { return apiError(error); }
}
