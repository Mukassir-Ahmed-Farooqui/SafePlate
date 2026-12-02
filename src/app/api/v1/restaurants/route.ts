import { NextResponse } from "next/server";
import { repo } from "@/lib/data";
import { errorResponse } from "@/lib/server/api";
import { API_HEADERS, guardPublicApi, LICENCE } from "@/lib/server/publicApi";
import { listQuerySchema } from "@/lib/validation";

/** GET /api/v1/restaurants?q=&area=&min_score=&max_score=&caterer=&limit=&offset= */
export async function GET(req: Request) {
  try {
    await guardPublicApi(req);
    const p = listQuerySchema.parse(Object.fromEntries(new URL(req.url).searchParams));
    const { rows, total } = await repo.listRestaurants({ ...p, caterer: p.caterer == null ? undefined : p.caterer === "true" });
    return NextResponse.json(
      {
        data: rows.map((r) => ({
          id: r.id, slug: r.slug, name: r.name, area: r.area, cuisine: r.cuisine, is_caterer: r.is_caterer, is_demo: r.is_demo,
          lat: r.lat, lng: r.lng, location_precision: r.location_precision, score: r.score, band: r.band,
          active_suspension: r.active_suspension, last_suspended_on: r.last_suspended_on, cleared_on: r.cleared_on, signal_count: r.signal_count, last_official_on: r.last_official_on,
        })),
        meta: { total, limit: p.limit, offset: p.offset, licence: LICENCE },
      },
      { headers: API_HEADERS },
    );
  } catch (err) {
    return errorResponse(err);
  }
}
