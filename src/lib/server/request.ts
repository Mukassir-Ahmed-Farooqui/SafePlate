import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { serverEnv } from "./env";

/** Client IP. On Vercel `x-real-ip` is set by the platform; x-forwarded-for's first hop is the fallback. */
export function clientIp(headers: Headers): string | null {
  const real = headers.get("x-real-ip");
  if (real) return real.trim();
  const fwd = headers.get("x-forwarded-for");
  return fwd ? fwd.split(",")[0].trim() : null;
}

/** We never store raw IPs: only a salted hash, used for abuse throttling. */
export function hashIp(ip: string | null): string | null {
  if (!ip || !serverEnv.IP_HASH_SALT) return null;
  return createHash("sha256").update(`${serverEnv.IP_HASH_SALT}:${ip}`).digest("hex");
}

/** Constant-time comparison for shared secrets. Empty/undefined expected secret never matches. */
export function secretsMatch(provided: string | null | undefined, expected: string | undefined): boolean {
  if (!expected || !provided) return false;
  const a = createHash("sha256").update(provided).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}
