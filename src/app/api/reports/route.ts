import { HttpError, json, writeRoute } from "@/lib/server/api";
import { createAdminClient } from "@/lib/supabase/server";
import { verifyTurnstile } from "@/lib/server/turnstile";
import { hashIp } from "@/lib/server/request";
import { loadOwnUpload, readExifGeo } from "@/lib/server/evidence";
import { checkExifGeo } from "@/lib/geo/exifCheck";
import { haversineMeters } from "@/lib/geo/distance";
import { isNearDuplicate } from "@/lib/security/imageHash";
import { reportSchema } from "@/lib/validation";

/**
 * Citizen report intake. Order matters: cheap checks first, storage reads last.
 * Session + confirmed email + per-user limit (writeRoute) → Turnstile → restaurant exists → photo ownership, size, magic
 * bytes → exact (SHA-256) and near (dHash) duplicate checks → EXIF geo-check → insert as `pending`.
 * The insert uses the service role because clients have no INSERT grant on citizen_reports at all.
 */
export const POST = writeRoute({ schema: reportSchema, bucket: "reports", verifiedEmail: true }, async ({ user, input, ip }) => {
  const captcha = await verifyTurnstile(input.turnstileToken, ip);
  if (captcha === "not_configured") throw new HttpError(503, "Reporting is temporarily unavailable.");
  if (captcha !== "ok") throw new HttpError(400, "Please complete the verification check.");

  const admin = createAdminClient();
  const { data: r, error: rErr } = await admin
    .from("restaurant_scores")
    .select("id, location_precision, lat, lng")
    .eq("id", input.restaurantId)
    .maybeSingle();
  if (rErr) throw rErr;
  if (!r) throw new HttpError(404, "Restaurant not found.");
  const restaurant = { lat: Number(r.lat), lng: Number(r.lng), location_precision: r.location_precision as "exact" | "locality" };

  let photo: { sha256: string; geo: ReturnType<typeof checkExifGeo>; exifPoint: { lat: number; lng: number } | null } | null = null;
  if (input.photoPath) {
    const up = await loadOwnUpload(input.photoPath, user.id, "report", false);
    const { data: dup } = await admin.from("citizen_reports").select("id").eq("photo_sha256", up.sha256).maybeSingle();
    if (dup) throw new HttpError(409, "This exact photo was already submitted.");
    if (input.photoDhash) {
      const { data: recent } = await admin
        .from("citizen_reports").select("photo_dhash").eq("restaurant_id", input.restaurantId).not("photo_dhash", "is", null)
        .order("created_at", { ascending: false }).limit(500);
      if (recent?.some((x) => isNearDuplicate(x.photo_dhash, input.photoDhash))) throw new HttpError(409, "A near-identical photo was already submitted for this place.");
    }
    const exif = await readExifGeo(up.bytes, up.mime);
    const geo = checkExifGeo(exif, restaurant);
    photo = { sha256: up.sha256, geo, exifPoint: exif.lat != null && exif.lng != null ? { lat: exif.lat, lng: exif.lng } : null };
  }

  // Location of the report: verified photo GPS > device GPS near the premises > the restaurant itself.
  const device = input.deviceLat != null && input.deviceLng != null ? { lat: input.deviceLat, lng: input.deviceLng } : null;
  const point =
    photo?.geo.result === "pass" && photo.exifPoint ? photo.exifPoint
    : device && haversineMeters(device, restaurant) < 1500 ? device
    : restaurant;

  const { data, error } = await admin
    .from("citizen_reports")
    .insert({
      restaurant_id: input.restaurantId,
      reporter_id: user.id,
      category: input.isSickness ? "sickness" : input.category,
      description: input.description,
      is_sickness: input.isSickness || input.category === "sickness",
      show_name: input.showName,
      reporter_display: input.showName && input.displayName ? input.displayName : "Anonymous",
      photo_path: input.photoPath ?? null,
      photo_sha256: photo?.sha256 ?? null,
      photo_dhash: input.photoPath ? input.photoDhash ?? null : null,
      geo_check: photo?.geo.result ?? "no_exif",
      geo_distance_m: photo?.geo.distance_m ?? null,
      location: `SRID=4326;POINT(${point.lng} ${point.lat})`,
      ip_hash: hashIp(ip),
    })
    .select("id")
    .single();
  if (error) {
    if (error.code === "23505") throw new HttpError(409, "This exact photo was already submitted.");
    throw error;
  }
  return json({ id: data.id, geoCheck: photo?.geo.result ?? "no_exif", geoReason: photo?.geo.reason ?? null }, { status: 201 });
});
