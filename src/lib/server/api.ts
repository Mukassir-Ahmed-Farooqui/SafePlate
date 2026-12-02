import "server-only";
import { NextResponse } from "next/server";
import { z, ZodError } from "zod";
import { isDemoMode } from "@/lib/env";
import { getSessionUser, type SessionUser } from "@/lib/supabase/server";
import type { AppRole } from "@/lib/types";
import { rateLimit, type Bucket } from "./rateLimit";
import { clientIp } from "./request";
import { ConfigError, requireWriteSecrets } from "./env";
import { errorCode } from "@/lib/i18n/ns/errors";

export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly publicMessage: string,
  ) {
    super(publicMessage);
  }
}

export function json(data: unknown, init?: ResponseInit) {
  return NextResponse.json(data, init);
}

/**
 * Logs the real error server-side; the client only ever sees a generic message and a reference id.
 * `code` names the message in the error dictionary, so the browser can show it in the reader's language.
 */
export function errorResponse(err: unknown): NextResponse {
  if (err instanceof HttpError) return json({ error: err.publicMessage, code: errorCode(err.publicMessage) }, { status: err.status });
  if (err instanceof ZodError) {
    return json(
      { error: "Some fields are invalid.", code: "invalid_fields", fields: err.issues.map((i) => ({ path: i.path.join("."), message: i.message })) },
      { status: 400 },
    );
  }
  const ref = crypto.randomUUID();
  console.error(`[api:${ref}]`, err instanceof ConfigError ? err.message : err);
  return json({ error: "Something went wrong on our side.", code: "server", ref }, { status: err instanceof ConfigError ? 503 : 500 });
}

interface WriteOptions<S extends z.ZodType> {
  schema: S;
  bucket: Bucket;
  roles?: readonly AppRole[]; // omit = any signed-in user
  verifiedEmail?: boolean; // require a confirmed email address
}

/** Gate for actions that publish under an account (citizen reports): the address must be confirmed. */
export function requireVerifiedEmail(user: Pick<SessionUser, "emailVerified">): void {
  if (!user.emailVerified) throw new HttpError(403, "Confirm your email address before sending a report. Check your inbox for the link.");
}

/**
 * Wrapper for every state-changing route: demo-mode guard → secrets present → session (verified with
 * Supabase Auth) → role → per-user rate limit → zod-parsed JSON body (size-capped).
 */
export function writeRoute<S extends z.ZodType>(
  opts: WriteOptions<S>,
  handler: (ctx: { user: SessionUser; input: z.infer<S>; req: Request; ip: string | null }) => Promise<Response>,
) {
  return async (req: Request): Promise<Response> => {
    try {
      if (isDemoMode) throw new HttpError(503, "Demo mode: connect Supabase to enable this action.");
      requireWriteSecrets();
      const user = await getSessionUser();
      if (!user) throw new HttpError(401, "Please sign in first.");
      if (opts.roles && !opts.roles.includes(user.role)) throw new HttpError(403, "Your account cannot do this.");
      if (opts.verifiedEmail) requireVerifiedEmail(user);
      const ip = clientIp(req.headers);
      const rl = await rateLimit(opts.bucket, `u:${user.id}`);
      if (!rl.ok) throw new HttpError(429, "Too many requests. Please wait and try again.");
      const input = opts.schema.parse(await readJson(req));
      return await handler({ user, input, req, ip });
    } catch (err) {
      return errorResponse(err);
    }
  };
}

const MAX_JSON_BYTES = 32 * 1024;

export async function readJson(req: Request): Promise<unknown> {
  // Compare the MIME essence exactly: "text/plain; x=application/json" is a CORS-safelisted type that a
  // cross-site no-cors fetch may send without a preflight, so a substring check would let it through.
  const type = (req.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
  if (type !== "application/json") throw new HttpError(415, "Send JSON.");
  // Browsers label cross-site requests; our own forms are always same-origin.
  if (req.headers.get("sec-fetch-site") === "cross-site") throw new HttpError(403, "Cross-site request refused.");
  const text = await req.text();
  if (text.length > MAX_JSON_BYTES) throw new HttpError(413, "Request too large.");
  try {
    return JSON.parse(text);
  } catch {
    throw new HttpError(400, "Malformed JSON.");
  }
}

/** Maps Postgres permission/constraint errors from RPCs to safe client messages. */
export function dbError(error: { code?: string; message?: string } | null): never {
  if (error?.code === "42501") throw new HttpError(403, "Not allowed.");
  if (error?.code === "P0002") throw new HttpError(409, "This item was already handled.");
  if (error?.code === "23505") throw new HttpError(409, "Already exists.");
  if (error?.code === "22023" || error?.code === "23514") throw new HttpError(400, "Invalid value.");
  throw new Error(`db: ${error?.code} ${error?.message}`);
}
