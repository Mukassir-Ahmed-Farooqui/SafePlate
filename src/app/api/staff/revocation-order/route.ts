import { dbError, json, writeRoute } from "@/lib/server/api";
import { createUserClient } from "@/lib/supabase/server";
import { revocationDecisionSchema } from "@/lib/validation";

/**
 * Inspector/admin decision on an owner's suspension-revocation order. public.decide_revocation_order() re-checks
 * the role, requires the official https source on approval, marks the order verified (which clears the
 * suspension in restaurant_clearance) and resolves the queue item; the audit trigger records who decided.
 */
export const POST = writeRoute({ schema: revocationDecisionSchema, bucket: "writes", roles: ["inspector", "admin"] }, async ({ input }) => {
  const { error } = await (await createUserClient()).rpc("decide_revocation_order", {
    p_action: input.actionId, p_approve: input.approve, p_source_url: input.approve ? input.sourceUrl : null,
  });
  if (error) dbError(error);
  return json({ ok: true });
});
