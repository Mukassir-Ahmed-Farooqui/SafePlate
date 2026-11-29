import { haversineMeters } from "./distance";

export const EXIF_RADIUS_M = 200;
export const EXIF_MAX_AGE_DAYS = 14;

export type GeoCheck = "pass" | "fail" | "no_exif";

export interface ExifGeo {
  lat?: number | null;
  lng?: number | null;
  takenAt?: Date | null;
}

export interface GeoCheckResult {
  result: GeoCheck;
  distance_m: number | null;
  reason: string;
}

/**
 * A citizen photo is geo-verified when its EXIF GPS position is within ~200 m of the
 * restaurant's recorded location and the photo is not older than 14 days.
 * For restaurants whose location is only known to locality precision, the radius is widened
 * to 1.5 km and the report can still only reach "corroborated", never "verified".
 */
export function checkExifGeo(
  exif: ExifGeo,
  restaurant: { lat: number; lng: number; location_precision?: "exact" | "locality" },
  now: Date = new Date(),
): GeoCheckResult {
  if (exif.lat == null || exif.lng == null || Number.isNaN(exif.lat) || Number.isNaN(exif.lng)) {
    return { result: "no_exif", distance_m: null, reason: "Photo has no GPS metadata" };
  }
  const radius = restaurant.location_precision === "locality" ? 1500 : EXIF_RADIUS_M;
  const distance = haversineMeters({ lat: exif.lat, lng: exif.lng }, restaurant);
  if (exif.takenAt) {
    const ageDays = (now.getTime() - exif.takenAt.getTime()) / 86_400_000;
    if (ageDays > EXIF_MAX_AGE_DAYS) {
      return { result: "fail", distance_m: Math.round(distance), reason: `Photo is ${Math.floor(ageDays)} days old` };
    }
    if (ageDays < -1) {
      return { result: "fail", distance_m: Math.round(distance), reason: "Photo timestamp is in the future" };
    }
  }
  if (distance <= radius) {
    return { result: "pass", distance_m: Math.round(distance), reason: `Taken ${Math.round(distance)} m from premises` };
  }
  return { result: "fail", distance_m: Math.round(distance), reason: `Taken ${Math.round(distance)} m away (limit ${radius} m)` };
}
