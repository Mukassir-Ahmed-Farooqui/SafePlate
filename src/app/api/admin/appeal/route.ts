import { dbError, json, writeRoute } from "@/lib/server/api";
import { createUserClient } from "@/lib/supabase/server";
import { appealDecisionSchema } from "@/lib/validation";

/** Upholding an appeal retracts the signal (kept in the audit log, removed from score and public view). */
export const POST = writeRoute({ schema: appealDecisionSchema, bucket: "writes", roles: ["moderator", "admin"] }, async ({ input }) => {
  const { error } = await (await createUserClient()).rpc("resolve_appeal", { p_appeal: input.appealId, p_uphold: input.uphold, p_resolution: input.resolution });
  if (error) dbError(error);
  return json({ ok: true });
});
