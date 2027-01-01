import "server-only";
import nodemailer from "nodemailer";

function configuredTransport() {
  if (!process.env.SMTP_HOST || !process.env.EMAIL_FROM) return null;
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT ?? 587),
    secure: process.env.SMTP_SECURE === "true",
    auth: process.env.SMTP_USER ? {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASSWORD,
    } : undefined,
  });
}

export async function sendTransactionalEmail(input: { to: string; subject: string; text: string; html: string }) {
  const transport = configuredTransport();
  if (!transport) {
    if (process.env.NODE_ENV === "production") throw new Error("SMTP is required for transactional email in production.");
    console.info("[DEV EMAIL PREVIEW]", { to: input.to, subject: input.subject, text: input.text });
    return;
  }
  await transport.sendMail({ from: process.env.EMAIL_FROM, ...input });
}

export function appUrl(path: string) {
  const base = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  return new URL(path, base).toString();
}
