import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireAdminApi } from "@/lib/auth/session";
import { apiError } from "@/lib/security/errors";

const allowed = new Set(["PENDING", "PUBLISHED", "HIDDEN", "REPORTED"]);
export async function GET(request: Request) {
  try {
    await requireAdminApi();
    const params = new URL(request.url).searchParams;
    const requested = params.get("status") ?? "ALL";
    const status = allowed.has(requested) ? requested as "PENDING" | "PUBLISHED" | "HIDDEN" | "REPORTED" : undefined;
    const items = await prisma.review.findMany({ where: status ? { status } : {}, orderBy: { createdAt: "desc" }, take: 200, include: { user: { select: { firstName: true, lastName: true, email: true } }, book: { select: { id: true, title: true, slug: true } } } });
    return NextResponse.json({ data: items }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) { return apiError(error); }
}
