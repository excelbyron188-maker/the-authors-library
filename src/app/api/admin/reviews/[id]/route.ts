import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireAdminApi } from "@/lib/auth/session";
import { assertSameOrigin } from "@/lib/security/origin";
import { AppError, apiError } from "@/lib/security/errors";
import { writeAudit } from "@/lib/services/audit";
const schema = z.object({ status: z.enum(["PENDING", "PUBLISHED", "HIDDEN", "REPORTED"]) });
export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try { assertSameOrigin(request); const admin = await requireAdminApi(); const { id } = await context.params; const body = schema.parse(await request.json()); const review = await prisma.review.update({ where: { id }, data: { status: body.status } }).catch((error: unknown) => { if (typeof error === "object" && error !== null && "code" in error && error.code === "P2025") throw new AppError("NOT_FOUND", "Review not found.", 404); throw error; }); await writeAudit({ actorId: admin.id, action: `REVIEW_${body.status}`, entityType: "Review", entityId: id }); return NextResponse.json({ data: { id: review.id, status: review.status } }); } catch (error) { return apiError(error); }
}
