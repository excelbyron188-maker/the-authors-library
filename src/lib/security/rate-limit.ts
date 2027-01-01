import "server-only";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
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
    throw new AppError("RATE_LIMIT_UNAVAILABLE", "Authentication is temporarily unavailable.", 503);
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
