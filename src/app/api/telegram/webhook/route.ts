import { createHash } from "node:crypto";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { serverEnv } from "@/lib/server/env";
import { secretsMatch } from "@/lib/server/request";
import { sendTelegram } from "@/lib/server/telegram";
import { repo } from "@/lib/data";
import { publicEnv } from "@/lib/env";

const update = z.object({
  message: z.object({ chat: z.object({ id: z.number().int() }), text: z.string().max(500).optional() }).optional(),
}).passthrough();

/**
 * Telegram bot webhook. Rejects any call without the secret header Telegram sends
 * (set with setWebhook secret_token). Fails closed when the secret is not configured.
 * Commands: /start <code> links the chat to an account; /score <name> replies with the current score.
 */
export async function POST(req: Request) {
  if (!secretsMatch(req.headers.get("x-telegram-bot-api-secret-token"), serverEnv.TELEGRAM_WEBHOOK_SECRET)) {
    return new Response(null, { status: 401 });
  }
  const parsed = update.safeParse(await req.json().catch(() => null));
  const msg = parsed.success ? parsed.data.message : undefined;
  if (!msg?.text) return Response.json({ ok: true });
  const chatId = msg.chat.id;
  const [cmd, ...rest] = msg.text.trim().split(/\s+/);
  const arg = rest.join(" ").slice(0, 80);

  if (cmd === "/start" && /^[A-Za-z0-9_-]{16}$/.test(arg)) {
    const admin = createAdminClient();
    const hash = createHash("sha256").update(arg).digest("hex");
    const { data } = await admin.from("telegram_links").select("user_id, link_code_expires_at").eq("link_code_hash", hash).maybeSingle();
    if (data && Date.parse(data.link_code_expires_at) > Date.now()) {
      await admin.from("telegram_links").update({ chat_id: chatId, linked_at: new Date().toISOString(), link_code_hash: null, link_code_expires_at: null }).eq("user_id", data.user_id);
      await sendTelegram(chatId, "Linked. You'll get SafePlate alerts for the places and areas you follow.");
    } else {
      await sendTelegram(chatId, "That code is invalid or expired. Create a new one on the Alerts page.");
    }
  } else if (cmd === "/score" && arg.length >= 2) {
    const { rows } = await repo.listRestaurants({ q: arg, limit: 3 });
    const text = rows.length
      ? rows.map((r) => `${r.name} (${r.area}): ${Math.round(r.score)}/100${r.active_suspension ? ", licence suspended" : ""}\n${publicEnv.NEXT_PUBLIC_SITE_URL}/r/${r.slug}`).join("\n\n")
      : "No match. Try a shorter name.";
    await sendTelegram(chatId, text);
  } else {
    await sendTelegram(chatId, "Commands:\n/score <restaurant name>\n/start <code> to link your account (get a code on the Alerts page)");
  }
  return Response.json({ ok: true });
}
