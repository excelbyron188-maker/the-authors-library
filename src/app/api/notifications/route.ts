import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireUser } from "@/lib/auth/session";
import { assertSameOrigin } from "@/lib/security/origin";
import { apiError } from "@/lib/security/errors";

const schema = z.object({ notificationId: z.string().min(1).max(100), read: z.boolean().default(true) });

export async function GET() {
  try {
    const user = await requireUser();
    const items = await prisma.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 80 });
    return NextResponse.json({ data: items }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) { return apiError(error); }
}

export async function PATCH(request: Request) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    const body = schema.parse(await request.json());
    await prisma.notification.updateMany({ where: { id: body.notificationId, userId: user.id }, data: { readAt: body.read ? new Date() : null } });
    return NextResponse.json({ data: { updated: true } }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) { return apiError(error); }
}
