import "server-only";
import { randomUUID } from "node:crypto";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { prisma } from "@/lib/db/prisma";
import { sha256 } from "@/lib/security/crypto";
import { AppError } from "./errors";

const production = process.env.NODE_ENV === "production";
const upstashRedis = process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN ? Redis.fromEnv() : null;
const upstashLimiters = new Map<string, Ratelimit>();
function getUpstashLimiter(max: number, windowSeconds: number) {
  if (!upstashRedis) return null;
  const key = `${max}:${windowSeconds}`;
  let limiter = upstashLimiters.get(key);
  if (!limiter) {
    limiter = new Ratelimit({ redis: upstashRedis, limiter: Ratelimit.slidingWindow(max, `${windowSeconds} s`), prefix: `author-platform:rl:${key}`, analytics: false });
    upstashLimiters.set(key, limiter);
  }
  return limiter;
}

const localBuckets = new Map<string, { count: number; resetAt: number }>();

export async function enforceRateLimit(key: string, max = 8, windowSeconds = 900) {
  const upstashLimiter = getUpstashLimiter(max, windowSeconds);
  if (upstashLimiter) {
    const result = await upstashLimiter.limit(key);
    if (!result.success) throw new AppError("RATE_LIMITED", "Too many attempts. Please try again later.", 429);
    return;
  }

  if (production) {
    // Use PostgreSQL as the production fallback when Upstash is not configured.
    // The upsert is atomic, so simultaneous requests cannot bypass the limit.
    const now = new Date();
    const resetAt = new Date(now.getTime() + windowSeconds * 1000);
    const keyHash = sha256(key);
    const [bucket] = await prisma.$queryRaw<Array<{ count: number }>>`
      INSERT INTO "RateLimitBucket" ("id", "keyHash", "count", "resetAt", "updatedAt")
      VALUES (${randomUUID()}, ${keyHash}, 1, ${resetAt}, ${now})
      ON CONFLICT ("keyHash") DO UPDATE
      SET
        "count" = CASE
          WHEN "RateLimitBucket"."resetAt" <= ${now} THEN 1
          ELSE "RateLimitBucket"."count" + 1
        END,
        "resetAt" = CASE
          WHEN "RateLimitBucket"."resetAt" <= ${now} THEN ${resetAt}
          ELSE "RateLimitBucket"."resetAt"
        END,
        "updatedAt" = ${now}
      RETURNING "count"
    `;
    if (!bucket || bucket.count > max) {
      throw new AppError("RATE_LIMITED", "Too many attempts. Please try again later.", 429);
    }
    return;
  }

  const now = Date.now();
  const current = localBuckets.get(key);
  if (!current || current.resetAt <= now) {
    localBuckets.set(key, { count: 1, resetAt: now + windowSeconds * 1000 });
    return;
  }
  current.count += 1;
  if (current.count > max) throw new AppError("RATE_LIMITED", "Too many attempts. Please try again later.", 429);
  if (localBuckets.size > 5_000) {
    for (const [bucketKey, bucket] of localBuckets) if (bucket.resetAt <= now) localBuckets.delete(bucketKey);
  }
}

export function requestFingerprint(request: Request) {
  const ip = request.headers.get("x-real-ip")?.trim()
    ?? request.headers.get("x-vercel-forwarded-for")?.split(",").at(-1)?.trim()
    ?? request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim()
    ?? "unknown";
  return ip.slice(0, 80);
}
