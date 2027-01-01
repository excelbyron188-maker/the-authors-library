import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireAdminApi } from "@/lib/auth/session";
import { assertSameOrigin } from "@/lib/security/origin";
import { AppError, apiError } from "@/lib/security/errors";
import { writeAudit } from "@/lib/services/audit";

const schema = z.object({ isActive: z.boolean() });
export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdminApi();
    const { id } = await context.params;
    const body = schema.parse(await request.json());
    const result = await prisma.discountCode.updateMany({ where: { id }, data: { isActive: body.isActive } });
    if (!result.count) throw new AppError("NOT_FOUND", "Discount code not found.", 404);
    await writeAudit({ actorId: admin.id, action: body.isActive ? "DISCOUNT_ACTIVATED" : "DISCOUNT_DEACTIVATED", entityType: "DiscountCode", entityId: id });
    return NextResponse.json({ data: { updated: true } });
  } catch (error) { return apiError(error); }
}
export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdminApi();
    const { id } = await context.params;
    const result = await prisma.discountCode.updateMany({ where: { id }, data: { isActive: false } });
    if (!result.count) throw new AppError("NOT_FOUND", "Discount code not found.", 404);
    await writeAudit({ actorId: admin.id, action: "DISCOUNT_ARCHIVED", entityType: "DiscountCode", entityId: id });
    return NextResponse.json({ data: { archived: true } });
  } catch (error) { return apiError(error); }
}
