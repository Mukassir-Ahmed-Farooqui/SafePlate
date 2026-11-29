import { dbError, json, writeRoute } from "@/lib/server/api";
import { createUserClient } from "@/lib/supabase/server";
import { followSchema } from "@/lib/validation";
import { z } from "zod";

export const POST = writeRoute({ schema: followSchema, bucket: "writes" }, async ({ user, input }) => {
  const { error } = await (await createUserClient())
    .from("follows")
    .upsert({ user_id: user.id, restaurant_id: input.restaurantId ?? null, area_id: input.areaId ?? null, channel: input.channel }, { onConflict: "user_id,restaurant_id,area_id,channel", ignoreDuplicates: true });
  if (error) dbError(error);
  return json({ ok: true }, { status: 201 });
});

export const DELETE = writeRoute({ schema: z.object({ id: z.string().uuid() }).strict(), bucket: "writes" }, async ({ user, input }) => {
  const { error } = await (await createUserClient()).from("follows").delete().eq("id", input.id).eq("user_id", user.id);
  if (error) dbError(error);
  return json({ ok: true });
});
