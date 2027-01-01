import "server-only";
import bcrypt from "bcryptjs";
import { AppError } from "@/lib/security/errors";

export function validatePassword(password: string) {
  if (password.length < 12 || password.length > 72) {
    throw new AppError("WEAK_PASSWORD", "Use a password between 12 and 72 characters.");
  }
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
    throw new AppError("WEAK_PASSWORD", "Include uppercase and lowercase letters and at least one number.");
  }
}

export async function hashPassword(password: string) {
  validatePassword(password);
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, passwordHash: string) {
  return bcrypt.compare(password, passwordHash);
}
