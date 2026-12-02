import { json, writeRoute } from "@/lib/server/api";
import { createAdminClient, createUserClient } from "@/lib/supabase/server";
import { deleteAccountSchema } from "@/lib/validation";

/**
 * Deletes the caller's own account (the body must say {"confirm":"DELETE"}).
 * 1. Soft-deletes the profile: clears personal settings and stamps deleted_at.
 * 2. Removes follows and the Telegram link (alert delivery data).
 * 3. Soft-deletes the auth user via the Admin API, which anonymises the email and blocks sign-in while
 *    keeping the id, so published reports and audit entries stay attributable to "a deleted account".
 * The service role is used only after writeRoute has verified the session, and only for the caller's id.
 */
export const POST = writeRoute({ schema: deleteAccountSchema, bucket: "writes" }, async ({ user }) => {
  const admin = createAdminClient();
  const steps = await Promise.all([
    admin.from("profiles").update({ deleted_at: new Date().toISOString(), display_name: null, home_area_id: null, preferred_locale: null }).eq("id", user.id),
    admin.from("follows").delete().eq("user_id", user.id),
    admin.from("telegram_links").delete().eq("user_id", user.id),
  ]);
  const failed = steps.find((s) => s.error);
  if (failed?.error) throw failed.error;
  const { error } = await admin.auth.admin.deleteUser(user.id, true);
  if (error) throw error;
  await (await createUserClient()).auth.signOut({ scope: "local" }).catch(() => undefined);
  return json({ ok: true });
});
