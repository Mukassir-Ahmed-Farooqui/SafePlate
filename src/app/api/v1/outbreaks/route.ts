import { NextResponse } from "next/server";
import { repo } from "@/lib/data";
import { errorResponse } from "@/lib/server/api";
import { API_HEADERS, guardPublicApi } from "@/lib/server/publicApi";

/** GET /api/v1/outbreaks: open illness clusters (≥3 sickness reports within 2 km in 48 h). No personal data. */
export async function GET(req: Request) {
  try {
    await guardPublicApi(req);
    const rows = await repo.listOutbreaks();
    return NextResponse.json(
      { data: rows.map((o) => ({ id: o.id, restaurant_ids: o.restaurant_ids, report_count: o.count, window_start: o.window_start, window_end: o.window_end })) },
      { headers: API_HEADERS },
    );
  } catch (err) {
    return errorResponse(err);
  }
}
