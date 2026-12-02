import { cookies } from "next/headers";
import { dbError, json, writeRoute } from "@/lib/server/api";
import { createUserClient } from "@/lib/supabase/server";
import { LOCALE_COOKIE } from "@/lib/i18n/server";
import { profileUpdateSchema } from "@/lib/validation";

/** Updates the caller's own profile settings. Runs under the user's JWT: RLS + the column grant decide what can change. */
export const POST = writeRoute({ schema: profileUpdateSchema, bucket: "writes" }, async ({ user, input }) => {
  const { error } = await (await createUserClient())
    .from("profiles")
    .update({ display_name: input.displayName || null, home_area_id: input.homeAreaId, preferred_locale: input.preferredLocale })
    .eq("id", user.id);
  if (error) dbError(error.code === "23503" ? { code: "22023" } : error); // unknown area id → 400
  if (input.preferredLocale) {
    (await cookies()).set(LOCALE_COOKIE, input.preferredLocale, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax", secure: process.env.NODE_ENV === "production" });
  }
  return json({ ok: true });
});
