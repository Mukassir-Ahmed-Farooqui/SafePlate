import { NextResponse } from "next/server";
import { z } from "zod";
import { repo } from "@/lib/data";
import { publicEnv } from "@/lib/env";
import { errorResponse } from "@/lib/server/api";
import { API_HEADERS, guardPublicApi, LICENCE } from "@/lib/server/publicApi";
import { digestItem } from "@/lib/feed/rss";
import { windowStart } from "@/lib/signals/raids";

const query = z.object({ area: z.string().regex(/^[a-z0-9-]{2,60}$/).optional() });

/** GET /api/v1/digest?area=<slug>: every finding observed in the last 7 days (India time), newest first. */
export async function GET(req: Request) {
  try {
    await guardPublicApi(req);
    const { area } = query.parse(Object.fromEntries(new URL(req.url).searchParams));
    const since = windowStart(7);
    const rows = await repo.signalsSince(since, { area, limit: 500 });
    return NextResponse.json(
      { data: rows.map((s) => digestItem(s, publicEnv.NEXT_PUBLIC_SITE_URL)), meta: { since, days: 7, area: area ?? null, count: rows.length, licence: LICENCE } },
      { headers: API_HEADERS },
    );
  } catch (err) {
    return errorResponse(err);
  }
}
