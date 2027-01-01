import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireUser } from "@/lib/auth/session";
import { assertSameOrigin } from "@/lib/security/origin";
import { apiError } from "@/lib/security/errors";

const schema = z.object({ sessionId: z.string().min(1) });
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    const { sessionId } = schema.parse(await request.json());
    await prisma.readingSession.updateMany({ where: { id: sessionId, userId: user.id, endedAt: null }, data: { endedAt: new Date() } });
    return NextResponse.json({ data: { ended: true } }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) { return apiError(error); }
}
