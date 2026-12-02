import "server-only";
import { createHash } from "node:crypto";
import exifr from "exifr";
import { createAdminClient } from "@/lib/supabase/server";
import { sniffMime, stripMetadata, type SniffedMime } from "@/lib/security/imageMeta";
import { HttpError } from "./api";

const MAX = 5 * 1024 * 1024;

/** Downloads a private upload and verifies ownership (path prefix), size and real file type (magic bytes). */
export async function loadOwnUpload(path: string, userId: string, purpose: "report" | "corrective" | "claim" | "checkin", allowPdf: boolean) {
  if (!path.startsWith(`${purpose}/${userId}/`)) throw new HttpError(403, "That upload does not belong to you.");
  const { data, error } = await createAdminClient().storage.from("evidence-raw").download(path);
  if (error || !data) throw new HttpError(400, "Upload not found. Please upload the file again.");
  const bytes = new Uint8Array(await data.arrayBuffer());
  if (bytes.length > MAX) throw new HttpError(413, "File is larger than 5 MB.");
  const mime = sniffMime(bytes);
  if (!mime || (mime === "application/pdf" && !allowPdf)) throw new HttpError(415, "Only JPEG, PNG or WebP photos are accepted.");
  return { bytes, mime, sha256: createHash("sha256").update(bytes).digest("hex") };
}

export async function readExifGeo(bytes: Uint8Array, mime: SniffedMime) {
  if (mime === "application/pdf") return {};
  try {
    const out = (await exifr.parse(Buffer.from(bytes), { gps: true, exif: true, tiff: true, xmp: false, icc: false, iptc: false, jfif: false })) as
      | { latitude?: number; longitude?: number; DateTimeOriginal?: Date }
      | undefined;
    return { lat: out?.latitude ?? null, lng: out?.longitude ?? null, takenAt: out?.DateTimeOriginal instanceof Date ? out.DateTimeOriginal : null };
  } catch {
    return {};
  }
}

/** Publishes a metadata-stripped copy (no GPS, no camera serials) to the public bucket. */
export async function publishSanitized(rawPath: string, publicPath: string): Promise<string> {
  const admin = createAdminClient();
  const { data, error } = await admin.storage.from("evidence-raw").download(rawPath);
  if (error || !data) throw new Error(`download raw: ${error?.message}`);
  const bytes = new Uint8Array(await data.arrayBuffer());
  const mime = sniffMime(bytes);
  if (!mime || mime === "application/pdf") throw new Error("not an image");
  const clean = stripMetadata(bytes);
  const up = await admin.storage.from("evidence-public").upload(publicPath, clean, { contentType: mime, upsert: true });
  if (up.error) throw new Error(`upload public: ${up.error.message}`);
  return publicPath;
}
