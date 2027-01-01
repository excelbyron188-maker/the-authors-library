import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import bcrypt from "bcryptjs";

async function main() {
  const email = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.BOOTSTRAP_ADMIN_PASSWORD;
  const firstName = process.env.BOOTSTRAP_ADMIN_FIRST_NAME ?? "Author";
  const lastName = process.env.BOOTSTRAP_ADMIN_LAST_NAME ?? "Administrator";
  const connectionString = process.env.DIRECT_DATABASE_URL ?? process.env.DATABASE_URL;
  if (!email || !password || !connectionString) {
    throw new Error("Set BOOTSTRAP_ADMIN_EMAIL, BOOTSTRAP_ADMIN_PASSWORD and a database URL before running this command.");
  }
  if (password.length < 16 || password.length > 72) throw new Error("Admin password must be between 16 and 72 characters.");
  const adapter = new PrismaPg({ connectionString, max: 1, connectionTimeoutMillis: 5000 });
  const prisma = new PrismaClient({ adapter });
  try {
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      if (existing.role === "ADMIN") throw new Error("An administrator already exists for that email. No changes were made.");
      throw new Error("That email belongs to a reader account. Use a separate administrator email.");
    }
    const passwordHash = await bcrypt.hash(password, 13);
    const username = `author_${email.split("@")[0].replace(/[^a-z0-9_]/gi, "").slice(0, 25) || "admin"}`;
    await prisma.user.create({
      data: {
        email, username, firstName, lastName, passwordHash,
        role: "ADMIN", status: "ACTIVE", emailVerifiedAt: new Date(), termsAcceptedAt: new Date(),
      },
    });
    console.info(`Administrator account created for ${email}. Remove bootstrap credentials from the environment now.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Admin bootstrap failed.");
  process.exitCode = 1;
});
