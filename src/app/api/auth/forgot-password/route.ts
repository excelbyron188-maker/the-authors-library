import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { issuePasswordResetToken } from "@/lib/auth/tokens";
import { assertSameOrigin } from "@/lib/security/origin";
import { enforceRateLimit, requestFingerprint } from "@/lib/security/rate-limit";
import { apiError } from "@/lib/security/errors";
import { sha256 } from "@/lib/security/crypto";

const schema = z.object({ email: z.email().transform((value) => value.toLowerCase()) });
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    await enforceRateLimit(`forgot:${requestFingerprint(request)}`, 5, 3600);
    const { email } = schema.parse(await request.json());
    await enforceRateLimit(`forgot-email:${sha256(email)}`, 3, 3600);
    const user = await prisma.user.findUnique({ where: { email }, select: { id: true, email: true, firstName: true, status: true } });
    if (user && user.status === "ACTIVE") {
      try { await issuePasswordResetToken(user); }
      catch (error) { console.error("Password reset email delivery failed", error instanceof Error ? error.message : "unknown"); }
    }
    return NextResponse.json({ data: { message: "If an active account matches that address, password reset instructions have been sent." } });
  } catch (error) { return apiError(error); }
}
