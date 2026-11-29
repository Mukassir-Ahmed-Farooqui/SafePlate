import { createAdminClient } from "@/lib/supabase/server";
import { errorResponse, HttpError, json } from "@/lib/server/api";
import { serverEnv } from "@/lib/server/env";
import { secretsMatch } from "@/lib/server/request";
import { sendTelegram } from "@/lib/server/telegram";
import { publicEnv } from "@/lib/env";

/**
 * Sends queued notifications (follower alerts, outbreak alerts to inspectors). Called by the GitHub
 * Actions workflow with `Authorization: Bearer $CRON_SECRET`. Fails closed if the secret is unset.
 */
export async function GET(req: Request) {
  try {
    const auth = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
    if (!secretsMatch(auth, serverEnv.CRON_SECRET)) throw new HttpError(401, "Unauthorized.");
    const admin = createAdminClient();
    const { data: pending, error } = await admin
      .from("notifications").select("id, user_id, kind, payload, attempts").is("sent_at", null).lt("attempts", 5)
      .order("created_at").limit(100);
    if (error) throw error;
    let sent = 0;
    for (const n of pending ?? []) {
      const text = describe(n.kind, n.payload as Record<string, unknown>);
      const [{ data: tg }, { data: u }] = await Promise.all([
        admin.from("telegram_links").select("chat_id").eq("user_id", n.user_id).maybeSingle(),
        admin.auth.admin.getUserById(n.user_id),
      ]);
      let ok = false;
      if (tg?.chat_id) ok = (await sendTelegram(Number(tg.chat_id), text)) || ok;
      if (u.user?.email && serverEnv.RESEND_API_KEY && serverEnv.ALERTS_FROM_EMAIL) ok = (await sendEmail(u.user.email, text)) || ok;
      await admin.from("notifications").update(ok ? { sent_at: new Date().toISOString() } : { attempts: (n.attempts ?? 0) + 1 }).eq("id", n.id);
      if (ok) sent += 1;
    }
    return json({ processed: pending?.length ?? 0, sent });
  } catch (err) {
    return errorResponse(err);
  }
}

function describe(kind: string, p: Record<string, unknown>): string {
  const site = publicEnv.NEXT_PUBLIC_SITE_URL;
  switch (kind) {
    case "new_signal": return `SafePlate: a new ${String(p.tier)} signal (${String(p.category).replace("_", " ")}) was recorded for a place you follow. ${site}/r/${String(p.restaurant_id)}`;
    case "outbreak": return `SafePlate ALERT: possible food-poisoning cluster (${String(p.reports)} reports within 2 km in 48 h). ${site}/inspector`;
    case "appeal_update": return `SafePlate: your appeal was ${p.upheld ? "upheld" : "not upheld"}. ${site}/owner`;
    case "claim_update": return `SafePlate: your listing claim was ${p.approved ? "approved" : "not approved"}. ${site}/owner`;
    default: return `SafePlate update: ${site}`;
  }
}

async function sendEmail(to: string, text: string): Promise<boolean> {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${serverEnv.RESEND_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({ from: serverEnv.ALERTS_FROM_EMAIL, to, subject: "SafePlate Hyderabad alert", text }),
    signal: AbortSignal.timeout(8000),
  }).catch(() => null);
  return !!res?.ok;
}
