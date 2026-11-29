import { dbError, HttpError, json, writeRoute } from "@/lib/server/api";
import { createUserClient } from "@/lib/supabase/server";
import { inspectionSchema } from "@/lib/validation";

/**
 * Field inspection log. Inserted with the inspector's JWT (RLS requires inspector/admin and
 * inspector_id = auth.uid()); a trigger turns score + findings into Verified signals and confirms
 * listed corrective actions.
 */
export const POST = writeRoute({ schema: inspectionSchema, bucket: "writes", roles: ["inspector", "admin"] }, async ({ user, input }) => {
  if (new Date(input.inspectedOn) > new Date()) throw new HttpError(400, "Inspection date cannot be in the future.");
  if (input.hygieneScorePct == null && input.findings.length === 0) throw new HttpError(400, "Record a score or at least one finding.");
  const { data, error } = await (await createUserClient())
    .from("inspections")
    .insert({
      restaurant_id: input.restaurantId,
      inspector_id: user.id,
      inspected_on: input.inspectedOn,
      hygiene_score_pct: input.hygieneScorePct ?? null,
      findings: input.findings,
      verify_corrective_ids: input.verifyCorrectiveIds,
      notes: input.notes ?? null,
      location: input.lat != null && input.lng != null ? `SRID=4326;POINT(${input.lng} ${input.lat})` : null,
    })
    .select("id")
    .single();
  if (error) dbError(error);
  return json({ id: data!.id }, { status: 201 });
});
