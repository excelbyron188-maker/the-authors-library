import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/session";

export async function GET() {
  const user = await getSessionUser();
  if (!user || user.status !== "ACTIVE") return NextResponse.json({ data: { user: null } });
  return NextResponse.json({
    data: { user: { id: user.id, email: user.email, username: user.username, firstName: user.firstName, lastName: user.lastName, role: user.role, emailVerified: Boolean(user.emailVerifiedAt) } },
    headers: { "Cache-Control": "private, no-store" },
  });
}
