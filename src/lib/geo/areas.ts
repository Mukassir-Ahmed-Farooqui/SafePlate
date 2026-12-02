import type { RestaurantSummary } from "@/lib/data/models";

export interface AreaStat {
  slug: string;
  name: string;
  lat: number; // centroid of the outlets on record (pins are locality-level)
  lng: number;
  count: number; // outlets with at least one record
  avg_score: number;
  high_risk: number;
  suspended: number;
  risk: number; // mean hygiene deficit, 100 − avg_score
}

/** Area-level aggregation over outlets that have records. Places with no data are left out of averages. */
export function areaStats(rows: RestaurantSummary[]): AreaStat[] {
  const by = new Map<string, RestaurantSummary[]>();
  for (const r of rows) {
    if (r.band === "no_data") continue;
    const key = r.area_slug ?? r.area;
    by.set(key, [...(by.get(key) ?? []), r]);
  }
  return [...by.entries()]
    .map(([slug, rs]) => {
      const avg = rs.reduce((a, r) => a + r.score, 0) / rs.length;
      return {
        slug, name: rs[0].area, count: rs.length,
        lat: rs.reduce((a, r) => a + r.lat, 0) / rs.length,
        lng: rs.reduce((a, r) => a + r.lng, 0) / rs.length,
        avg_score: Math.round(avg * 10) / 10,
        high_risk: rs.filter((r) => r.band === "high_risk").length,
        suspended: rs.filter((r) => r.active_suspension).length,
        risk: Math.round((100 - avg) * 10) / 10,
      };
    })
    .sort((a, b) => b.risk - a.risk || b.count - a.count || a.name.localeCompare(b.name));
}
