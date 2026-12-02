import { dbError, json, writeRoute } from "@/lib/server/api";
import { createAdminClient, createUserClient } from "@/lib/supabase/server";
import { publishSanitized } from "@/lib/server/evidence";
import { moderateSchema } from "@/lib/validation";

const RPC = {
  citizen_report: ["moderate_report", "p_report"],
  business_response: ["moderate_response", "p_response"],
  corrective_action: ["moderate_corrective", "p_action"],
  claim: ["moderate_claim", "p_claim"],
  open_while_suspended: ["resolve_open_alert", "p_suspension"], // "approve" = reviewed; nothing is published
} as const;

/**
 * Moderator decision. The decision itself runs as a SECURITY DEFINER function called with the
 * moderator's JWT (it re-checks the role and writes the audit trail). Only publishing the
 * metadata-stripped photo needs the service role.
 */
export const POST = writeRoute({ schema: moderateSchema, bucket: "writes", roles: ["moderator", "admin"] }, async ({ input }) => {
  const [fn, arg] = RPC[input.itemType];
  const params: Record<string, unknown> = { [arg]: input.itemId };
  if (input.itemType !== "open_while_suspended") params[input.itemType === "business_response" ? "p_publish" : "p_approve"] = input.approve;
  const { error } = await (await createUserClient()).rpc(fn, params);
  if (error) dbError(error);

  if (input.approve && (input.itemType === "citizen_report" || input.itemType === "corrective_action")) {
    const admin = createAdminClient();
    const table = input.itemType === "citizen_report" ? "citizen_reports" : "corrective_actions";
    const rawCol = input.itemType === "citizen_report" ? "photo_path" : "proof_path";
    const pubCol = input.itemType === "citizen_report" ? "public_photo_path" : "public_proof_path";
    const { data } = await admin.from(table).select(rawCol).eq("id", input.itemId).maybeSingle();
    const raw = (data as Record<string, string | null> | null)?.[rawCol];
    if (raw && !raw.endsWith(".pdf")) {
      const ext = raw.split(".").pop();
      const publicPath = await publishSanitized(raw, `${table}/${input.itemId}.${ext}`);
      await admin.from(table).update({ [pubCol]: publicPath }).eq("id", input.itemId);
    }
  }
  return json({ ok: true });
});
