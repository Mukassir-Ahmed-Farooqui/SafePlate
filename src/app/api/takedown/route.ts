import { errorResponse, HttpError, json, readJson } from "@/lib/server/api";
import { createAdminClient } from "@/lib/supabase/server";
import { isDemoMode } from "@/lib/env";
import { rateLimit } from "@/lib/server/rateLimit";
import { clientIp, hashIp } from "@/lib/server/request";
import { verifyTurnstile } from "@/lib/server/turnstile";
import { requireWriteSecrets } from "@/lib/server/env";
import { takedownSchema } from "@/lib/validation";

/** Correction / takedown / grievance request. Open to anyone (no account), protected by Turnstile + IP limit. */
export async function POST(req: Request) {
  try {
    if (isDemoMode) throw new HttpError(503, "Demo mode: requests are not stored. Email the grievance officer instead.");
    requireWriteSecrets();
    const ip = clientIp(req.headers);
    if (!(await rateLimit("forms", `ip:${hashIp(ip) ?? "unknown"}`)).ok) throw new HttpError(429, "Too many requests. Try again later.");
    const input = takedownSchema.parse(await readJson(req));
    const captcha = await verifyTurnstile(input.turnstileToken, ip);
    if (captcha === "not_configured") throw new HttpError(503, "This form is temporarily unavailable.");
    if (captcha !== "ok") throw new HttpError(400, "Please complete the verification check.");
    const { error } = await createAdminClient().from("takedown_requests").insert({
      requester_name: input.name, requester_email: input.email, relationship: input.relationship, target_url: input.targetUrl, reason: input.reason,
    });
    if (error) throw error;
    return json({ ok: true }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
