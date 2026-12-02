import { dbError, HttpError, json, writeRoute } from "@/lib/server/api";
import { createUserClient } from "@/lib/supabase/server";
import { loadOwnUpload } from "@/lib/server/evidence";
import { revocationOrderSchema } from "@/lib/validation";

/**
 * The owner of a claimed outlet uploads the authority's order revoking its licence suspension. It is stored as a
 * corrective action of kind "revocation_order" (RLS: only on a restaurant the user owns), queued for review, and
 * changes nothing public until an inspector or admin approves it with the official source.
 */
export const POST = writeRoute({ schema: revocationOrderSchema, bucket: "writes", roles: ["owner", "admin"] }, async ({ user, input }) => {
  await loadOwnUpload(input.proofPath, user.id, "corrective", true);
  const sb = await createUserClient();
  const { data: sig } = await sb.from("signals").select("restaurant_id, category").eq("id", input.signalId).maybeSingle();
  if (!sig) throw new HttpError(404, "Signal not found.");
  if (sig.category !== "licence_suspended") throw new HttpError(400, "Only a licence suspension can be cleared with an authority order.");
  const { error } = await sb.from("corrective_actions").insert({
    signal_id: input.signalId, restaurant_id: sig.restaurant_id, author_id: user.id, description: input.description,
    proof_path: input.proofPath, kind: "revocation_order",
  });
  if (error) dbError(error);
  return json({ ok: true, status: "submitted" }, { status: 201 });
});
