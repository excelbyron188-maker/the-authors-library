import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireUser } from "@/lib/auth/session";
import { assertSameOrigin } from "@/lib/security/origin";
import { AppError, apiError } from "@/lib/security/errors";
import { writeAudit } from "@/lib/services/audit";

const schema = z.object({ firstName: z.string().trim().min(1).max(80), lastName: z.string().trim().min(1).max(80), username: z.string().trim().min(3).max(40).regex(/^[a-zA-Z0-9_]+$/), timezone: z.string().trim().min(1).max(64) });
export async function PATCH(request: Request) {
  try {
    assertSameOrigin(request); const user = await requireUser(); const body = schema.parse(await request.json());
    try { new Intl.DateTimeFormat("en", { timeZone: body.timezone }); } catch { throw new AppError("INVALID_TIMEZONE", "Enter a valid IANA timezone, for example Africa/Lagos."); }
    const updated = await prisma.user.update({ where: { id: user.id }, data: body, select: { firstName: true, lastName: true, username: true, timezone: true } }).catch((error: unknown) => { if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") throw new AppError("USERNAME_TAKEN", "That username is already in use.", 409); throw error; });
    await writeAudit({ actorId: user.id, action: "PROFILE_UPDATED", entityType: "User", entityId: user.id, ip: request.headers.get("x-forwarded-for") });
    return NextResponse.json({ data: updated }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) { return apiError(error); }
}
