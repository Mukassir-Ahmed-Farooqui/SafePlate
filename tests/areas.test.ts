import { describe, expect, it } from "vitest";
import { areaStats } from "@/lib/geo/areas";
import type { RestaurantSummary } from "@/lib/data/models";

const r = (area: string, score: number, band: RestaurantSummary["band"], extra: Partial<RestaurantSummary> = {}): RestaurantSummary => ({
  id: `${area}-${score}`, slug: `${area}-${score}`, name: "x", area, area_slug: area.toLowerCase(), address: null, lat: 17.4, lng: 78.4,
  location_precision: "locality", fssai_licence: null, cuisine: null, is_caterer: false, is_demo: false, claimed: false,
  score, band, signal_count: 1, last_official_on: null, active_suspension: false, last_suspended_on: null, cleared_on: null, ...extra,
});

describe("areaStats", () => {
  it("averages scores and counts high-risk and suspended outlets per area, riskiest first", () => {
    const s = areaStats([
      r("Charminar", 60, "high_risk", { active_suspension: true, lat: 17.36 }),
      r("Charminar", 90, "good", { lat: 17.38 }),
      r("Madhapur", 95, "good"),
    ]);
    expect(s.map((a) => a.slug)).toEqual(["charminar", "madhapur"]);
    expect(s[0]).toMatchObject({ count: 2, avg_score: 75, high_risk: 1, suspended: 1, risk: 25 });
    expect(s[0].lat).toBeCloseTo(17.37);
  });
  it("leaves out places with no records", () => {
    expect(areaStats([r("Kondapur", 100, "no_data", { signal_count: 0 })])).toEqual([]);
  });
});
