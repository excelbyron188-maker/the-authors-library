import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireAdminApi } from "@/lib/auth/session";
import { assertSameOrigin } from "@/lib/security/origin";
import { AppError, apiError } from "@/lib/security/errors";
import { writeAudit } from "@/lib/services/audit";

const schema = z.object({
  code: z.string().trim().toUpperCase().min(3).max(40).regex(/^[A-Z0-9][A-Z0-9_-]*$/),
  type: z.enum(["PERCENTAGE", "FIXED"]),
  value: z.coerce.number().positive().max(1_000_000),
  currency: z.string().trim().length(3).transform((v) => v.toUpperCase()).optional().nullable(),
  minimumPurchase: z.coerce.number().nonnegative().optional().nullable(),
  maxRedemptions: z.coerce.number().int().positive().max(1_000_000).optional().nullable(),
  maxRedemptionsPerUser: z.coerce.number().int().positive().max(1000).optional().nullable(),
  startsAt: z.iso.datetime().optional().nullable(),
  expiresAt: z.iso.datetime().optional().nullable(),
  isActive: z.boolean().default(true),
}).refine((v) => v.type !== "PERCENTAGE" || v.value <= 100, { message: "Percentage discounts cannot exceed 100%.", path: ["value"] })
  .refine((v) => !v.startsAt || !v.expiresAt || new Date(v.expiresAt) > new Date(v.startsAt), { message: "Expiry must be later than the start date.", path: ["expiresAt"] });

export async function GET() {
  try {
    await requireAdminApi();
    const items = await prisma.discountCode.findMany({ orderBy: { createdAt: "desc" }, take: 200, include: { _count: { select: { redemptions: true } } } });
    return NextResponse.json({ data: items.map((item) => ({ ...item, value: item.value.toString(), minimumPurchase: item.minimumPurchase?.toString() ?? null })) }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) { return apiError(error); }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdminApi();
    const body = schema.parse(await request.json());
    if (body.type === "FIXED" && !body.currency) throw new AppError("CURRENCY_REQUIRED", "A fixed discount must specify its currency.");
    const item = await prisma.discountCode.create({ data: {
      code: body.code, type: body.type, value: body.value, currency: body.currency ?? null,
      minimumPurchase: body.minimumPurchase ?? null, maxRedemptions: body.maxRedemptions ?? null,
      maxRedemptionsPerUser: body.maxRedemptionsPerUser ?? null,
      startsAt: body.startsAt ? new Date(body.startsAt) : null,
      expiresAt: body.expiresAt ? new Date(body.expiresAt) : null,
      isActive: body.isActive,
    } }).catch((error: unknown) => {
      if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") throw new AppError("DISCOUNT_EXISTS", "That discount code already exists.", 409);
      throw error;
    });
    await writeAudit({ actorId: admin.id, action: "DISCOUNT_CREATED", entityType: "DiscountCode", entityId: item.id });
    return NextResponse.json({ data: { ...item, value: item.value.toString(), minimumPurchase: item.minimumPurchase?.toString() ?? null } }, { status: 201 });
  } catch (error) { return apiError(error); }
}
