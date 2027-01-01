import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { requireAdminApi } from "@/lib/auth/session";
import { assertSameOrigin } from "@/lib/security/origin";
import { apiError } from "@/lib/security/errors";
import { writeAudit } from "@/lib/services/audit";

const schema = z.object({ title: z.string().trim().min(3).max(180), body: z.string().trim().min(10).max(5000), audience: z.enum(["ALL_READERS", "PURCHASERS"]).default("ALL_READERS"), status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).default("DRAFT") });

async function notifyReaders(tx: Prisma.TransactionClient, announcement: { id: string; title: string; body: string; audience: "ALL_READERS" | "PURCHASERS" }) {
  const recipients = await tx.user.findMany({ where: {
    role: "READER", status: "ACTIVE", emailVerifiedAt: { not: null },
    ...(announcement.audience === "PURCHASERS" ? { entitlements: { some: { revokedAt: null } } } : {}),
  }, select: { id: true } });
  if (recipients.length) await tx.notification.createMany({ data: recipients.map((user) => ({ userId: user.id, type: "ANNOUNCEMENT", title: announcement.title, body: announcement.body.slice(0, 1000), href: "/announcements", announcementId: announcement.id })) });
}

export async function GET() {
  try {
    await requireAdminApi();
    const items = await prisma.announcement.findMany({ orderBy: { updatedAt: "desc" }, take: 150, include: { _count: { select: { notifications: true } } } });
    return NextResponse.json({ data: items }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) { return apiError(error); }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdminApi();
    const body = schema.parse(await request.json());
    const announcement = await prisma.$transaction(async (tx) => {
      const item = await tx.announcement.create({ data: { title: body.title, body: body.body, audience: body.audience, status: body.status, publishedAt: body.status === "PUBLISHED" ? new Date() : null } });
      if (body.status === "PUBLISHED") await notifyReaders(tx, item);
      return item;
    });
    await writeAudit({ actorId: admin.id, action: "ANNOUNCEMENT_CREATED", entityType: "Announcement", entityId: announcement.id });
    return NextResponse.json({ data: announcement }, { status: 201 });
  } catch (error) { return apiError(error); }
}
