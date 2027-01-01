import { NextResponse } from "next/server";
import { verifyEmailToken } from "@/lib/auth/tokens";
import { verifyTokenSchema } from "@/lib/validation/schemas";
import { assertSameOrigin } from "@/lib/security/origin";
import { enforceRateLimit, requestFingerprint } from "@/lib/security/rate-limit";
import { apiError, AppError } from "@/lib/security/errors";
import { sha256 } from "@/lib/security/crypto";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    // Versioned keys start a clean verification window without removing other rate-limit records.
    await enforceRateLimit(`verify-email:v2:${requestFingerprint(request)}`, 30, 900);
    const { token } = verifyTokenSchema.parse(await request.json());
    await enforceRateLimit(`verify-token:v2:${sha256(token)}`, 30, 900);
    const verified = await verifyEmailToken(token);
    if (!verified) throw new AppError("INVALID_TOKEN", "This verification link is invalid or has expired.", 400);
    return NextResponse.json({ data: { message: "Email verified. You can now sign in." } });
  } catch (error) {
    return apiError(error);
  }
}
