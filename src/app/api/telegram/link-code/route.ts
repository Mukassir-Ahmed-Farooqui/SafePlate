import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";
import { json, writeRoute } from "@/lib/server/api";
import { createAdminClient } from "@/lib/supabase/server";

/** One-time code (15 min) the user sends to the bot as `/start <code>`. Only its hash is stored. */
export const POST = writeRoute({ schema: z.object({}).strict(), bucket: "writes" }, async ({ user }) => {
  const code = randomBytes(12).toString("base64url");
  const { error } = await createAdminClient().from("telegram_links").upsert({
    user_id: user.id,
    link_code_hash: createHash("sha256").update(code).digest("hex"),
    link_code_expires_at: new Date(Date.now() + 15 * 60_000).toISOString(),
  });
  if (error) throw error;
  return json({ code });
});
