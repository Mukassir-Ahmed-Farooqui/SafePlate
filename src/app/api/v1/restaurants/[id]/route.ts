import { NextResponse } from "next/server";
import { repo } from "@/lib/data";
import { errorResponse, HttpError } from "@/lib/server/api";
import { API_HEADERS, guardPublicApi, LICENCE } from "@/lib/server/publicApi";

/** GET /api/v1/restaurants/{id-or-slug}: profile, score breakdown and signals with sources. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await guardPublicApi(req);
    const { id } = await params;
    if (!/^[a-z0-9-]{2,120}$/.test(id)) throw new HttpError(400, "Invalid id.");
    const r = await repo.getRestaurant(id);
    if (!r) throw new HttpError(404, "Not found.");
    return NextResponse.json(
      {
        data: {
          id: r.id, slug: r.slug, name: r.name, area: r.area, cuisine: r.cuisine, is_caterer: r.is_caterer, is_demo: r.is_demo,
          lat: r.lat, lng: r.lng, location_precision: r.location_precision, claimed: r.claimed,
          score: r.score, band: r.band, active_suspension: r.active_suspension, last_suspended_on: r.last_suspended_on, cleared_on: r.cleared_on, confidence: r.breakdown.confidence,
          breakdown: r.breakdown.rows,
          signals: r.signals.map((s) => ({
            id: s.id, category: s.category, trust_tier: s.trust_tier, observed_on: s.observed_on, summary: s.summary, status: s.status,
            authority: s.authority, hygiene_score_pct: s.hygiene_score_pct, is_demo: s.is_demo,
            sources: s.sources.map((x) => ({ publisher: x.publisher, url: x.url, kind: x.kind, published_at: x.published_at })),
            owner_responses: s.responses.map((x) => ({ body: x.body, created_at: x.created_at })),
            corrective_action: s.corrective ? { description: s.corrective.description, status: s.corrective.status } : null,
          })),
        },
        meta: { licence: LICENCE },
      },
      { headers: API_HEADERS },
    );
  } catch (err) {
    return errorResponse(err);
  }
}
