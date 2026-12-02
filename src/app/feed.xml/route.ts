import { repo } from "@/lib/data";
import { publicEnv } from "@/lib/env";
import { buildRss } from "@/lib/feed/rss";
import { windowStart } from "@/lib/signals/raids";
import { errorResponse } from "@/lib/server/api";
import { guardPublicApi } from "@/lib/server/publicApi";

/** RSS feed of real (non-demo) findings from the last 30 days, newest first. */
export async function GET(req: Request) {
  try {
    await guardPublicApi(req);
    const site = publicEnv.NEXT_PUBLIC_SITE_URL;
    const rows = (await repo.signalsSince(windowStart(30), { limit: 200 })).filter((s) => !s.is_demo);
    const xml = buildRss(rows, {
      siteUrl: site,
      selfUrl: `${site}/feed.xml`,
      title: "SafePlate Hyderabad: food-safety findings",
      description: "Raids, licence suspensions, inspections and moderated citizen reports for Hyderabad eateries, with trust tiers and sources.",
    });
    return new Response(xml, {
      headers: { "content-type": "application/rss+xml; charset=utf-8", "cache-control": "public, s-maxage=900, stale-while-revalidate=3600", "x-content-type-options": "nosniff" },
    });
  } catch (err) {
    return errorResponse(err);
  }
}
