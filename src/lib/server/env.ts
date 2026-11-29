import "server-only";
import { z } from "zod";
import { isDemoMode } from "@/lib/env";

const serverSchema = z.object({
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(20).optional(),
  IP_HASH_SALT: z.string().min(16).optional(),
  CRON_SECRET: z.string().min(16).optional(),
  TURNSTILE_SECRET_KEY: z.string().optional(),
  UPSTASH_REDIS_REST_URL: z.string().url().optional(),
  UPSTASH_REDIS_REST_TOKEN: z.string().optional(),
  TELEGRAM_BOT_TOKEN: z.string().optional(),
  TELEGRAM_WEBHOOK_SECRET: z.string().min(16).optional(),
  RESEND_API_KEY: z.string().optional(),
  ALERTS_FROM_EMAIL: z.string().email().optional(),
});

// Blank values and the "change-me..." placeholders from .env.example count as unset, so a copied example
// file fails closed (cron 401, writes 503) instead of running with a publicly known secret.
const blankToUndefined = (o: Record<string, string | undefined>) =>
  Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v === "" || /^change-me/i.test(v ?? "") ? undefined : v]));

export const serverEnv = serverSchema.parse(
  blankToUndefined({
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    IP_HASH_SALT: process.env.IP_HASH_SALT,
    CRON_SECRET: process.env.CRON_SECRET,
    TURNSTILE_SECRET_KEY: process.env.TURNSTILE_SECRET_KEY,
    UPSTASH_REDIS_REST_URL: process.env.UPSTASH_REDIS_REST_URL,
    UPSTASH_REDIS_REST_TOKEN: process.env.UPSTASH_REDIS_REST_TOKEN,
    TELEGRAM_BOT_TOKEN: process.env.TELEGRAM_BOT_TOKEN,
    TELEGRAM_WEBHOOK_SECRET: process.env.TELEGRAM_WEBHOOK_SECRET,
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    ALERTS_FROM_EMAIL: process.env.ALERTS_FROM_EMAIL,
  }),
);

/** Throws when a production deployment is missing secrets that protect write paths. */
export function requireWriteSecrets(): void {
  if (isDemoMode) return;
  const missing = (["SUPABASE_SERVICE_ROLE_KEY", "IP_HASH_SALT"] as const).filter((k) => !serverEnv[k]);
  if (missing.length) throw new ConfigError(`Missing server secrets: ${missing.join(", ")}`);
}

export class ConfigError extends Error {}
