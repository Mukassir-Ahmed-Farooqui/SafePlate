import { dbError, HttpError, json, writeRoute } from "@/lib/server/api";
import { createUserClient } from "@/lib/supabase/server";
import { responseSchema } from "@/lib/validation";

/** Right of reply. Inserted with the owner's own JWT: RLS checks they own the restaurant the signal belongs to. */
export const POST = writeRoute({ schema: responseSchema, bucket: "writes", roles: ["owner", "admin"] }, async ({ user, input }) => {
  const sb = await createUserClient();
  const { data: sig } = await sb.from("signals").select("restaurant_id").eq("id", input.signalId).maybeSingle();
  if (!sig) throw new HttpError(404, "Signal not found.");
  const { error } = await sb.from("business_responses").insert({ signal_id: input.signalId, restaurant_id: sig.restaurant_id, author_id: user.id, body: input.body });
  if (error) dbError(error);
  return json({ ok: true, status: "pending" }, { status: 201 });
});
