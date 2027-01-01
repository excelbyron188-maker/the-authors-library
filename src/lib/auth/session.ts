import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { createOpaqueToken, sha256 } from "@/lib/security/crypto";
import { AppError } from "@/lib/security/errors";

export const SESSION_COOKIE = "author_library_session";
const SESSION_DAYS = 30;

type UserSummary = {
  id: string;
  email: string;
  username: string;
  firstName: string;
  lastName: string;
  role: "READER" | "ADMIN";
  status: "ACTIVE" | "SUSPENDED" | "DISABLED";
  emailVerifiedAt: Date | null;
  timezone: string;
};

export async function createSession(userId: string) {
  const token = createOpaqueToken(32);
  const tokenHash = sha256(token);
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  const requestHeaders = await headers();
  const userAgent = requestHeaders.get("user-agent")?.slice(0, 500) ?? null;

  await prisma.session.create({ data: { tokenHash, userId, expiresAt, userAgent } });
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) {
    await prisma.session.updateMany({
      where: { tokenHash: sha256(token), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
  cookieStore.set(SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(0),
  });
}

export async function getSessionUser(): Promise<UserSummary | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = await prisma.session.findFirst({
    where: { tokenHash: sha256(token), revokedAt: null, expiresAt: { gt: new Date() }, user: { status: "ACTIVE" } },
    select: {
      id: true,
      user: {
        select: {
          id: true,
          email: true,
          username: true,
          firstName: true,
          lastName: true,
          role: true,
          status: true,
          emailVerifiedAt: true,
          timezone: true,
        },
      },
    },
  });
  if (!session) return null;
  void prisma.session.update({ where: { id: session.id }, data: { lastSeenAt: new Date() } }).catch(() => undefined);
  return session.user;
}

export async function requireUser() {
  const user = await getSessionUser();
  if (!user) throw new AppError("UNAUTHENTICATED", "Please sign in to continue.", 401);
  if (!user.emailVerifiedAt) throw new AppError("EMAIL_NOT_VERIFIED", "Verify your email address to continue.", 403);
  return user;
}

export async function requireAdminPage() {
  const user = await getSessionUser();
  if (!user || user.role !== "ADMIN" || user.status !== "ACTIVE") redirect("/admin-login");
  return user;
}

export async function requireAdminApi() {
  const user = await requireUser();
  if (user.role !== "ADMIN") throw new AppError("FORBIDDEN", "Administrator access is required.", 403);
  return user;
}

export async function requireReaderOrAdmin() {
  return requireUser();
}
