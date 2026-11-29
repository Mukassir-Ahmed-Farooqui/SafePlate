import "server-only";
import { rateLimit } from "./rateLimit";
import { clientIp } from "./request";
import { HttpError } from "./api";

export const API_HEADERS = {
  "cache-control": "public, s-maxage=300, stale-while-revalidate=600",
  "access-control-allow-origin": "*",
  "x-content-type-options": "nosniff",
};

export async function guardPublicApi(req: Request): Promise<void> {
  const rl = await rateLimit("publicApi", `ip:${clientIp(req.headers) ?? "unknown"}`);
  if (!rl.ok) throw new HttpError(429, "Rate limit: 60 requests per minute per IP.");
}

export const LICENCE = "Signals: facts as reported by the cited sources. Compilation: CC BY 4.0, SafePlate Hyderabad.";
