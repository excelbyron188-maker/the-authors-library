import "server-only";
import { prisma } from "@/lib/db/prisma";
import { createOpaqueToken, sha256 } from "@/lib/security/crypto";
import { sendTransactionalEmail, appUrl } from "./email";

export async function issueVerificationToken(user: { id: string; email: string; firstName: string }) {
  const token = createOpaqueToken(32);
  await prisma.verificationToken.create({
    data: { tokenHash: sha256(token), userId: user.id, expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) },
  });
  const url = appUrl(`/verify-email?token=${encodeURIComponent(token)}`);
  await sendTransactionalEmail({
    to: user.email,
    subject: "Verify your email address",
    text: `Hello ${user.firstName}, verify your email: ${url}`,
    html: `<p>Hello ${escapeHtml(user.firstName)},</p><p><a href="${url}">Verify your email address</a></p><p>This link expires in 24 hours.</p>`,
  });
}

export async function issuePasswordResetToken(user: { id: string; email: string; firstName: string }) {
  const token = createOpaqueToken(32);
  await prisma.passwordResetToken.create({
    data: { tokenHash: sha256(token), userId: user.id, expiresAt: new Date(Date.now() + 30 * 60 * 1000) },
  });
  const url = appUrl(`/reset-password?token=${encodeURIComponent(token)}`);
  await sendTransactionalEmail({
    to: user.email,
    subject: "Reset your password",
    text: `Hello ${user.firstName}, reset your password: ${url}`,
    html: `<p>Hello ${escapeHtml(user.firstName)},</p><p><a href="${url}">Reset your password</a></p><p>This link expires in 30 minutes.</p>`,
  });
}

export async function verifyEmailToken(token: string) {
  const tokenHash = sha256(token);
  return prisma.$transaction(async (tx) => {
    const record = await tx.verificationToken.findFirst({ where: { tokenHash, usedAt: null, expiresAt: { gt: new Date() } } });
    if (!record) return false;
    await tx.user.update({ where: { id: record.userId }, data: { emailVerifiedAt: new Date() } });
    await tx.verificationToken.update({ where: { id: record.id }, data: { usedAt: new Date() } });
    return true;
  });
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character] ?? character);
}
