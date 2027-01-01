import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { hashPassword } from "@/lib/auth/password";
import { sha256 } from "@/lib/security/crypto";
import { passwordResetSchema } from "@/lib/validation/schemas";
import { assertSameOrigin } from "@/lib/security/origin";
import { enforceRateLimit, requestFingerprint } from "@/lib/security/rate-limit";
import { apiError, AppError } from "@/lib/security/errors";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    await enforceRateLimit(`reset-password:${requestFingerprint(request)}`, 5, 900);
    const { token, password } = passwordResetSchema.parse(await request.json());
    await enforceRateLimit(`reset-token:${sha256(token)}`, 5, 900);
    const passwordHash = await hashPassword(password);
    const result = await prisma.$transaction(async (tx) => {
      const record = await tx.passwordResetToken.findFirst({ where: { tokenHash: sha256(token), usedAt: null, expiresAt: { gt: new Date() } } });
      if (!record) return false;
      await tx.user.update({ where: { id: record.userId }, data: { passwordHash } });
      await tx.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } });
      await tx.session.updateMany({ where: { userId: record.userId, revokedAt: null }, data: { revokedAt: new Date() } });
      return true;
    });
    if (!result) throw new AppError("INVALID_TOKEN", "This reset link is invalid or has expired.", 400);
    return NextResponse.json({ data: { message: "Password updated. Sign in with your new password." } });
  } catch (error) { return apiError(error); }
}
