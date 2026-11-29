import { json, writeRoute } from "@/lib/server/api";
import { createAdminClient } from "@/lib/supabase/server";
import { signUploadSchema } from "@/lib/validation";

const EXT = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "application/pdf": "pdf" } as const;

/**
 * Issues a one-time signed upload URL into the PRIVATE evidence bucket. The server chooses the path
 * (<purpose>/<user id>/<random uuid>.<ext>), so a user can only ever reference their own uploads.
 * The bucket enforces the 5 MB limit and MIME allow-list again; the consuming route re-checks magic bytes.
 */
export const POST = writeRoute({ schema: signUploadSchema, bucket: "uploads" }, async ({ user, input }) => {
  const path = `${input.purpose}/${user.id}/${crypto.randomUUID()}.${EXT[input.mime]}`;
  const { data, error } = await createAdminClient().storage.from("evidence-raw").createSignedUploadUrl(path);
  if (error || !data) throw new Error(`signed url: ${error?.message}`);
  return json({ path, token: data.token });
});
