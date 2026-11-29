import { repo } from "@/lib/data";
import { errorResponse, HttpError } from "@/lib/server/api";
import { qrSvg } from "@/lib/server/qr";
import { rateLimit } from "@/lib/server/rateLimit";
import { clientIp } from "@/lib/server/request";

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params;
    if (!/^[a-z0-9-]{2,120}$/.test(slug)) throw new HttpError(400, "Invalid slug.");
    if (!(await rateLimit("publicApi", `ip:${clientIp(req.headers)}`)).ok) throw new HttpError(429, "Too many requests.");
    if (!(await repo.getRestaurant(slug))) throw new HttpError(404, "Not found.");
    return new Response(await qrSvg(slug), {
      headers: { "content-type": "image/svg+xml", "cache-control": "public, max-age=86400", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'" },
    });
  } catch (err) {
    return errorResponse(err);
  }
}
