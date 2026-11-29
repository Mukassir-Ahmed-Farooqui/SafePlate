import "server-only";
import { isDemoMode } from "@/lib/env";
import { serverEnv } from "./env";

/**
 * Verifies a Cloudflare Turnstile token. Fails CLOSED: with a live backend and no secret configured,
 * every protected form is rejected (503) instead of silently skipping the check.
 */
export async function verifyTurnstile(token: string | undefined, ip: string | null): Promise<"ok" | "invalid" | "not_configured"> {
  if (!serverEnv.TURNSTILE_SECRET_KEY) return isDemoMode ? "ok" : "not_configured";
  if (!token || token.length > 2048) return "invalid";
  const body = new URLSearchParams({ secret: serverEnv.TURNSTILE_SECRET_KEY, response: token });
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
