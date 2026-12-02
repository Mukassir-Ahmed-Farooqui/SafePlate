import "server-only";
import { isDemoMode, publicEnv } from "@/lib/env";
import { serverEnv } from "./env";

type Result = "ok" | "invalid" | "not_configured";
interface TurnstileConfig { siteKey?: string; secret?: string; demo: boolean }

let warned = false;

/**
 * Verifies a Cloudflare Turnstile token.
 * - Both keys set: the token must verify with Cloudflare (as before).
 * - Neither key set (pre-production, see SECURITY.md): the captcha is skipped with a one-time warning;
 *   rate limits, the CSRF checks and email verification remain the abuse protection.
 * - Only one key set: a half-configured deployment fails CLOSED (503) rather than guessing.
 */
export async function verifyTurnstileWith(cfg: TurnstileConfig, token: string | undefined, ip: string | null): Promise<Result> {
  if (!cfg.secret && !cfg.siteKey) {
    if (!cfg.demo && !warned) {
      warned = true;
      console.warn("[turnstile] TURNSTILE_SECRET_KEY and NEXT_PUBLIC_TURNSTILE_SITE_KEY are unset: captcha checks are skipped.");
    }
    return "ok";
  }
  if (!cfg.secret) return cfg.demo ? "ok" : "not_configured";
  if (!token || token.length > 2048) return "invalid";
  const body = new URLSearchParams({ secret: cfg.secret, response: token });
  if (ip) body.set("remoteip", ip);
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
      signal: AbortSignal.timeout(5000),
    });
    const json = (await res.json()) as { success?: boolean };
    return json.success === true ? "ok" : "invalid";
  } catch {
    return "invalid";
  }
}

export function verifyTurnstile(token: string | undefined, ip: string | null): Promise<Result> {
  return verifyTurnstileWith(
    { siteKey: publicEnv.NEXT_PUBLIC_TURNSTILE_SITE_KEY, secret: serverEnv.TURNSTILE_SECRET_KEY, demo: isDemoMode },
    token,
    ip,
  );
}
