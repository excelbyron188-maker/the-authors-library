import { NextResponse } from "next/server";
import { destroySession } from "@/lib/auth/session";
import { assertSameOrigin } from "@/lib/security/origin";
import { apiError } from "@/lib/security/errors";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    await destroySession();
    return NextResponse.json({ data: { message: "Signed out." } });
  } catch (error) {
    return apiError(error);
  }
}
