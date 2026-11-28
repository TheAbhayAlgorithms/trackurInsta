import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

type DurationUnit = "1 m" | "10 s" | "1 h";

const limiters = new Map<string, Ratelimit>();

function getRedis(): Redis | null {
  if (
    !process.env.UPSTASH_REDIS_REST_URL ||
    !process.env.UPSTASH_REDIS_REST_TOKEN
  ) {
    return null;
  }
  return Redis.fromEnv();
}

export async function rateLimitByIp(
  identifier: string,
  requests: number,
  window: DurationUnit
): Promise<boolean> {
  const redis = getRedis();
  if (!redis) {
    // Rate limiting is a no-op when Upstash env vars are not configured locally
    return true;
  }

  const cacheKey = `${requests}:${window}`;
  let limiter = limiters.get(cacheKey);
  if (!limiter) {
    limiter = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(requests, window),
      analytics: false,
      prefix: "followlens_rl",
    });
    limiters.set(cacheKey, limiter);
  }

  const { success } = await limiter.limit(identifier);
  return success;
}
