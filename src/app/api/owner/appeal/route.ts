import { dbError, HttpError, json, writeRoute } from "@/lib/server/api";
import { createUserClient } from "@/lib/supabase/server";
import { appealSchema } from "@/lib/validation";

/** Appeal a signal. Opening an appeal marks the signal "under appeal"; a moderator must answer within 7 days. */
export const POST = writeRoute({ schema: appealSchema, bucket: "writes", roles: ["owner", "admin"] }, async ({ user, input }) => {
  const sb = await createUserClient();
  const { data: sig } = await sb.from("signals").select("restaurant_id, status").eq("id", input.signalId).maybeSingle();
  if (!sig) throw new HttpError(404, "Signal not found.");
  if (sig.status !== "active") throw new HttpError(409, "This signal already has an open appeal or decision.");
  const { error } = await sb.from("appeals").insert({ signal_id: input.signalId, restaurant_id: sig.restaurant_id, filed_by: user.id, grounds: input.grounds });
  if (error) dbError(error);
  return json({ ok: true }, { status: 201 });
});
