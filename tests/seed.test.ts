import { describe, expect, it } from "vitest";
import seed from "../data/seed.json";

describe("seed data integrity", () => {
  const sources = new Map(seed.sources.map((s) => [s.id, s]));
  it("has 25+ real restaurants", () => {
    expect(seed.restaurants.filter((r) => !r.is_demo).length).toBeGreaterThanOrEqual(25);
  });
  it("every signal on a real business cites at least one https source", () => {
    for (const s of seed.signals.filter((x) => !x.is_demo)) {
      expect(s.source_ids.length, s.summary).toBeGreaterThan(0);
      for (const id of s.source_ids) expect(sources.get(id)?.url).toMatch(/^https:\/\//);
    }
  });
  it("fictional businesses are clearly labelled and only they carry citizen reports / allegations", () => {
    const demoIds = new Set(seed.restaurants.filter((r) => r.is_demo).map((r) => r.id));
    for (const r of seed.restaurants.filter((x) => x.is_demo)) expect(r.name.startsWith("[Demo]")).toBe(true);
    for (const rep of seed.reports) expect(demoIds.has(rep.restaurant_id)).toBe(true);
    for (const s of seed.signals.filter((x) => x.trust_tier !== "verified")) expect(demoIds.has(s.restaurant_id)).toBe(true);
  });
  it("real pins are marked locality-precision", () => {
    for (const r of seed.restaurants) expect(r.location_precision).toBe("locality");
  });
});
