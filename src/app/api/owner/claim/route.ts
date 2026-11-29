import { dbError, json, writeRoute } from "@/lib/server/api";
import { createUserClient } from "@/lib/supabase/server";
import { loadOwnUpload } from "@/lib/server/evidence";
import { claimSchema } from "@/lib/validation";

/** Any signed-in user may file a claim; a moderator approves it after checking the licence certificate. */
export const POST = writeRoute({ schema: claimSchema, bucket: "writes" }, async ({ user, input }) => {
  await loadOwnUpload(input.evidencePath, user.id, "claim", true);
  const { error } = await (await createUserClient())
    .from("claims")
    .insert({ restaurant_id: input.restaurantId, user_id: user.id, fssai_licence: input.fssaiLicence, evidence_path: input.evidencePath });
  if (error) dbError(error);
  return json({ ok: true }, { status: 201 });
});
