import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const connectionString = process.env.DIRECT_DATABASE_URL ?? process.env.DATABASE_URL;
if (!connectionString) throw new Error("Set a database URL before seeding.");
const adapter = new PrismaPg({ connectionString, max: 1 });
const prisma = new PrismaClient({ adapter });

async function main() {
  const categories = ["Leadership", "Quotes", "Novels"];
  for (const [sortOrder, name] of categories.entries()) {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    await prisma.category.upsert({ where: { slug }, update: { sortOrder, isActive: true }, create: { name, slug, sortOrder } });
  }
  const achievements = [
    { code: "FIRST_BOOK" as const, name: "First Steps", description: "Start your first book.", icon: "book-open" },
    { code: "FINISH_FIRST_BOOK" as const, name: "The Finisher", description: "Complete your first book.", icon: "award" },
    { code: "THREE_DAY_STREAK" as const, name: "Finding a Rhythm", description: "Read on three consecutive days.", icon: "flame" },
    { code: "SEVEN_DAY_STREAK" as const, name: "A Week of Wonder", description: "Read on seven consecutive days.", icon: "sparkles" },
    { code: "TEN_HOURS_READ" as const, name: "Ten Hours Well Spent", description: "Reach ten hours of meaningful reading.", icon: "clock" },
  ];
  for (const achievement of achievements) {
    await prisma.achievement.upsert({ where: { code: achievement.code }, update: achievement, create: achievement });
  }
  await prisma.siteSettings.upsert({
    where: { id: "default" },
    update: {},
    create: { id: "default", settings: { currency: "NGN", siteName: process.env.NEXT_PUBLIC_SITE_NAME ?? "The Author's Library", authorName: process.env.NEXT_PUBLIC_AUTHOR_NAME ?? "The Author" } },
  });
  console.info("Base categories, reading achievements and site settings are ready. No demo reader, book or sales records were created.");
}

main().finally(async () => prisma.$disconnect());
