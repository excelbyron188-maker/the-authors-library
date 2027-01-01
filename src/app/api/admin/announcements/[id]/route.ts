import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireAdminApi } from "@/lib/auth/session";
import { assertSameOrigin } from "@/lib/security/origin";
import { AppError, apiError } from "@/lib/security/errors";
import { writeAudit } from "@/lib/services/audit";

const schema = z.object({ title: z.string().trim().min(3).max(180).optional(), body: z.string().trim().min(10).max(5000).optional(), audience: z.enum(["ALL_READERS", "PURCHASERS"]).optional(), status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).optional() });
export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdminApi();
    const { id } = await context.params;
    const body = schema.parse(await request.json());
    const existing = await prisma.announcement.findUnique({ where: { id } });
    if (!existing) throw new AppError("NOT_FOUND", "Announcement not found.", 404);
    let shouldNotify = false;
    await prisma.$transaction(async (tx) => {
      const { status, ...fields } = body;
      const updated = await tx.announcement.update({ where: { id }, data: fields });
      if (status === "PUBLISHED" && !existing.publishedAt) {
        const publishedAt = new Date();
        const changed = await tx.announcement.updateMany({ where: { id, publishedAt: null }, data: { status: "PUBLISHED", publishedAt } });
        shouldNotify = changed.count === 1;
        if (shouldNotify) {
          const audience = body.audience ?? existing.audience;
          const recipients = await tx.user.findMany({ where: { role: "READER", status: "ACTIVE", emailVerifiedAt: { not: null }, ...(audience === "PURCHASERS" ? { entitlements: { some: { revokedAt: null } } } : {}) }, select: { id: true } });
          if (recipients.length) await tx.notification.createMany({ data: recipients.map((user) => ({ userId: user.id, type: "ANNOUNCEMENT", title: updated.title, body: updated.body.slice(0, 1000), href: "/announcements", announcementId: updated.id })) });
        }
      } else if (status) {
        await tx.announcement.update({ where: { id }, data: { status } });
      }
    });
    await writeAudit({ actorId: admin.id, action: "ANNOUNCEMENT_UPDATED", entityType: "Announcement", entityId: id, metadata: { fields: Object.keys(body) } });
    return NextResponse.json({ data: { id, updated: true, notified: shouldNotify } });
  } catch (error) { return apiError(error); }
}
export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdminApi();
    const { id } = await context.params;
    const result = await prisma.announcement.updateMany({ where: { id }, data: { status: "ARCHIVED" } });
    if (!result.count) throw new AppError("NOT_FOUND", "Announcement not found.", 404);
    await writeAudit({ actorId: admin.id, action: "ANNOUNCEMENT_ARCHIVED", entityType: "Announcement", entityId: id });
    return NextResponse.json({ data: { archived: true } });
  } catch (error) { return apiError(error); }
}
