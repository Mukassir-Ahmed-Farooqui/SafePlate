import { dbError, HttpError, json, writeRoute } from "@/lib/server/api";
import { createUserClient } from "@/lib/supabase/server";
import { loadOwnUpload } from "@/lib/server/evidence";
import { correctiveSchema } from "@/lib/validation";

/** Fix proof. Starts as `submitted` (no score recovery) until a moderator or inspector reviews it. */
export const POST = writeRoute({ schema: correctiveSchema, bucket: "writes", roles: ["owner", "admin"] }, async ({ user, input }) => {
  await loadOwnUpload(input.proofPath, user.id, "corrective", true);
  const sb = await createUserClient();
  const { data: sig } = await sb.from("signals").select("restaurant_id").eq("id", input.signalId).maybeSingle();
  if (!sig) throw new HttpError(404, "Signal not found.");
  const { error } = await sb.from("corrective_actions").insert({
    signal_id: input.signalId, restaurant_id: sig.restaurant_id, author_id: user.id, description: input.description, proof_path: input.proofPath,
  });
  if (error) dbError(error);
  return json({ ok: true, status: "submitted" }, { status: 201 });
});
