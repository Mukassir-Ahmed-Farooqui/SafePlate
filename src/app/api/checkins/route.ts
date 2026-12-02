import { dbError, HttpError, json, writeRoute } from "@/lib/server/api";
import { createUserClient } from "@/lib/supabase/server";
import { loadOwnUpload } from "@/lib/server/evidence";
import { checkinSchema } from "@/lib/validation";

/**
 * "Is it open?" check-in. Session + confirmed email + per-user limit (writeRoute) → optional photo ownership and
 * real file type → public.record_checkin() with the user's JWT, which re-checks the email, the distance to the
 * outlet (150 m, 500 m for locality pins) and the one-per-6-hours rule, and stores no position. Check-ins never
 * create signals, so they cannot move the score or a trust tier.
 */
export const POST = writeRoute({ schema: checkinSchema, bucket: "checkins", verifiedEmail: true }, async ({ user, input }) => {
  if (input.photoPath) await loadOwnUpload(input.photoPath, user.id, "checkin", false);
  const { data, error } = await (await createUserClient()).rpc("record_checkin", {
    p_restaurant: input.restaurantId, p_is_open: input.isOpen, p_lat: input.lat, p_lng: input.lng, p_photo_path: input.photoPath ?? null,
  });
  if (error?.code === "SP404") throw new HttpError(404, "Restaurant not found.");
  if (error?.code === "SP422") throw new HttpError(422, "You need to be at the restaurant to check in.");
  if (error?.code === "SP429") throw new HttpError(429, "You already checked in here in the last 6 hours.");
  if (error) dbError(error);
  return json({ id: data }, { status: 201 });
});
