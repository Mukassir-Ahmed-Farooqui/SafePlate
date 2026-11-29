import "server-only";
import QRCode from "qrcode";
import { publicEnv } from "@/lib/env";

export function profileUrl(slug: string): string {
  return new URL(`/r/${slug}`, publicEnv.NEXT_PUBLIC_SITE_URL).toString();
}

/** QR for a restaurant's live profile. Slug is validated by callers; the URL is built from config, never from the request. */
export async function qrSvg(slug: string): Promise<string> {
  return QRCode.toString(profileUrl(slug), { type: "svg", errorCorrectionLevel: "M", margin: 1, color: { dark: "#123E5CFF", light: "#FFFFFFFF" } });
}
