import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { verifyPassword } from "@/lib/auth/password";
import { createSession } from "@/lib/auth/session";
import { loginSchema } from "@/lib/validation/schemas";
import { assertSameOrigin } from "@/lib/security/origin";
import { enforceRateLimit, requestFingerprint } from "@/lib/security/rate-limit";
import { AppError, apiError } from "@/lib/security/errors";
import { sha256 } from "@/lib/security/crypto";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    await enforceRateLimit(`login:${requestFingerprint(request)}`, 8, 900);
    const body = loginSchema.parse(await request.json());
    await enforceRateLimit(`login-account:${sha256(body.email)}`, 10, 900);
    const user = await prisma.user.findUnique({ where: { email: body.email } });
    const valid = user ? await verifyPassword(body.password, user.passwordHash) : false;
    if (!user || !valid || user.status !== "ACTIVE") {
      throw new AppError("INVALID_CREDENTIALS", "Email or password is incorrect.", 401);
    }
    if (!user.emailVerifiedAt) {
      throw new AppError("EMAIL_NOT_VERIFIED", "Please verify your email address before signing in.", 403);
    }
    await createSession(user.id);
    return NextResponse.json({
      data: { user: { id: user.id, firstName: user.firstName, lastName: user.lastName, email: user.email, role: user.role } },
    });
  } catch (error) {
    return apiError(error);
  }
}
