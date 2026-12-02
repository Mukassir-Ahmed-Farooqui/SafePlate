import "server-only";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { serverEnv } from "./env";
import { MemoryRateLimiter } from "@/lib/security/memoryRateLimiter";

export type Bucket = "publicApi" | "reports" | "checkins" | "writes" | "forms" | "uploads" | "auth";

const LIMITS: Record<Bucket, { limit: number; windowSec: number }> = {
  publicApi: { limit: 60, windowSec: 60 }, // open data API, per IP
  reports: { limit: 5, windowSec: 3600 }, // citizen reports, per user
  checkins: { limit: 20, windowSec: 3600 }, // open/closed check-ins, per user (the DB also allows 1 per outlet per 6 h)
  uploads: { limit: 10, windowSec: 3600 }, // signed upload URLs, per user
  writes: { limit: 30, windowSec: 60 }, // other authenticated writes, per user
  forms: { limit: 5, windowSec: 3600 }, // takedown requests, per IP
  auth: { limit: 10, windowSec: 600 }, // magic-link requests, per IP
};

const redis =
  serverEnv.UPSTASH_REDIS_REST_URL && serverEnv.UPSTASH_REDIS_REST_TOKEN
    ? new Redis({ url: serverEnv.UPSTASH_REDIS_REST_URL, token: serverEnv.UPSTASH_REDIS_REST_TOKEN })
    : null;

const upstash = new Map<Bucket, Ratelimit>();
const memory = new Map<Bucket, MemoryRateLimiter>();

/**
 * Upstash sliding window when configured (shared across serverless instances); otherwise an
 * in-memory fixed window per instance. If Upstash errors we fall back to memory rather than
 * failing open.
 */
export async function rateLimit(bucket: Bucket, key: string): Promise<{ ok: boolean; resetAt: number }> {
  const { limit, windowSec } = LIMITS[bucket];
  if (redis) {
    let rl = upstash.get(bucket);
    if (!rl) {
      rl = new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(limit, `${windowSec} s`), prefix: `sp:${bucket}` });
      upstash.set(bucket, rl);
    }
    try {
      const r = await rl.limit(key);
      return { ok: r.success, resetAt: r.reset };
    } catch {
      // fall through to memory limiter
    }
  }
  let m = memory.get(bucket);
  if (!m) {
    m = new MemoryRateLimiter(limit, windowSec * 1000);
    memory.set(bucket, m);
  }
  const r = m.check(key);
  return { ok: r.ok, resetAt: r.resetAt };
}
