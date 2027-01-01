import { z } from "zod";

const slug = z.string().trim().min(2).max(180).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const currency = z.string().trim().length(3).transform((value) => value.toUpperCase());

export const registerSchema = z.object({
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().min(1).max(80),
  username: z.string().trim().min(3).max(40).regex(/^[a-zA-Z0-9_]+$/, "Username can contain only letters, numbers and underscores."),
  email: z.email().transform((value) => value.toLowerCase()),
  password: z.string().min(12).max(72),
  acceptedTerms: z.literal(true),
});

export const loginSchema = z.object({ email: z.email().transform((value) => value.toLowerCase()), password: z.string().min(1).max(72) });

export const bookCreateSchema = z.object({
  title: z.string().trim().min(2).max(200),
  slug: slug,
  subtitle: z.string().trim().max(240).optional().nullable(),
  description: z.string().trim().min(30).max(12000),
  authorName: z.string().trim().min(2).max(160).optional(),
  price: z.coerce.number().positive().max(1_000_000),
  currency,
  coverImageUrl: z.url().optional().nullable(),
  coverPublicId: z.string().max(500).optional().nullable(),
  categoryIds: z.array(z.string().min(1)).max(20).default([]),
  genreIds: z.array(z.string().min(1)).max(30).default([]),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).default("DRAFT"),
  allowPreview: z.boolean().default(false),
  isFeatured: z.boolean().default(false),
});

export const collectionCreateSchema = z.object({
  name: z.string().trim().min(2).max(160),
  slug,
  description: z.string().trim().min(10).max(6000),
  type: z.enum(["CURATED", "AUTOMATIC"]).default("CURATED"),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).default("DRAFT"),
  coverImageUrl: z.url().optional().nullable(),
  coverPublicId: z.string().max(500).optional().nullable(),
  bannerImageUrl: z.url().optional().nullable(),
  isFeatured: z.boolean().default(false),
  displayOrder: z.number().int().min(0).max(10000).default(0),
  bookIds: z.array(z.string().min(1)).max(100).default([]),
  rule: z.object({ categoryIds: z.array(z.string()).max(20).optional(), genreIds: z.array(z.string()).max(30).optional() }).optional().nullable(),
});

export const progressSchema = z.object({
  bookId: z.string().min(1),
  position: z.string().min(1).max(500),
  progressPercent: z.number().min(0).max(100),
  sessionId: z.string().min(1),
  active: z.boolean().default(false),
});

export const checkoutSchema = z.object({
  items: z.array(z.discriminatedUnion("type", [
    z.object({ type: z.literal("BOOK"), id: z.string().min(1) }),
    z.object({ type: z.literal("BUNDLE"), id: z.string().min(1) }),
  ])).min(1).max(10),
  discountCode: z.string().trim().max(40).optional(),
});

export const passwordResetSchema = z.object({ token: z.string().min(20).max(200), password: z.string().min(12).max(72) });
export const verifyTokenSchema = z.object({ token: z.string().min(20).max(200) });

export function parseJson<T>(schema: z.ZodType<T>, input: unknown): T {
  return schema.parse(input);
}
