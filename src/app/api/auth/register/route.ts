import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { hashPassword } from "@/lib/auth/password";
import { issueVerificationToken } from "@/lib/auth/tokens";
import { registerSchema } from "@/lib/validation/schemas";
import { assertSameOrigin } from "@/lib/security/origin";
import { enforceRateLimit, requestFingerprint } from "@/lib/security/rate-limit";
import { AppError, apiError } from "@/lib/security/errors";
import { sha256 } from "@/lib/security/crypto";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    await enforceRateLimit(`register:${requestFingerprint(request)}`, 5, 3600);
    const body = registerSchema.parse(await request.json());
    await enforceRateLimit(`register-email:${sha256(body.email)}`, 3, 3600);
    const passwordHash = await hashPassword(body.password);
    const user = await prisma.user.create({
      data: {
        firstName: body.firstName,
        lastName: body.lastName,
        username: body.username,
        email: body.email,
        passwordHash,
        role: "READER",
        termsAcceptedAt: new Date(),
      },
      select: { id: true, email: true, firstName: true },
    }).catch((error: unknown) => {
      if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
        throw new AppError("ACCOUNT_EXISTS", "An account with those details already exists.", 409);
      }
      throw error;
    });
    await issueVerificationToken(user);
    return NextResponse.json({ data: { message: "Account created. Check your email to verify your address." } }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
