import { describe, expect, it } from "vitest";
import { featuredRaid, groupRaids, monthStart, windowStart } from "@/lib/signals/raids";
import type { FeedSignal } from "@/lib/data/models";

const sig = (slug: string, category: FeedSignal["category"], observed_on: string, extra: Partial<FeedSignal> = {}): FeedSignal => ({
  id: `${slug}-${category}-${observed_on}`, restaurant_id: slug, category, trust_tier: "corroborated", observed_on, summary: "", status: "active",
  authority: null, hygiene_score_pct: null, sources: [], corrective: null, responses: [], is_demo: false,
  restaurant: { slug, name: slug.toUpperCase(), area: "Charminar", area_slug: "charminar" }, ...extra,
});

describe("windowStart", () => {
  it("counts today (India time) as day 1", () => {
    expect(windowStart(7, new Date("2026-12-02T01:00:00Z"))).toBe("2026-11-26");
    // 20:00 UTC on 1 Dec is already 2 Dec in Hyderabad
    expect(windowStart(1, new Date("2026-12-01T20:00:00Z"))).toBe("2026-12-02");
  });
});

describe("groupRaids", () => {
  it("merges same-day findings for an outlet and flags suspensions first", () => {
    const g = groupRaids([
      sig("b", "pests", "2026-12-01"),
      sig("a", "pests", "2026-12-01"),
      sig("a", "licence_suspended", "2026-12-01"),
      sig("a", "pests", "2026-12-01", { id: "dup" }),
      sig("c", "notice", "2026-11-28"),
    ]);
    expect(g.map((x) => x.slug)).toEqual(["a", "b", "c"]);
    expect(g[0]).toMatchObject({ suspended: true, categories: ["pests", "licence_suspended"] });
  });
  it("leaves out clean inspections and retracted signals", () => {
    expect(groupRaids([sig("a", "inspection_pass", "2026-12-01"), sig("b", "pests", "2026-12-01", { status: "retracted" })])).toEqual([]);
  });
  it("does not list a lifted suspension or a reported reopening as a raid", () => {
    expect(groupRaids([sig("a", "cleared", "2026-12-01"), sig("b", "reopened", "2026-12-01")])).toEqual([]);
  });
});

describe("monthStart", () => {
  it("uses the India calendar month", () => {
    expect(monthStart(new Date("2026-12-02T01:00:00Z"))).toBe("2026-12-01");
    expect(monthStart(new Date("2026-11-30T19:00:00Z"))).toBe("2026-12-01"); // 00:30 IST on 1 Dec
  });
});

describe("featuredRaid", () => {
  it("features the newest day's suspension with the most findings", () => {
    const g = groupRaids([
      sig("a", "licence_suspended", "2026-12-01"),
      sig("n", "licence_suspended", "2026-12-01"), sig("n", "pests", "2026-12-01"), sig("n", "records", "2026-12-01"),
      sig("z", "pests", "2026-12-01"), sig("z", "rotten", "2026-12-01"), sig("z", "expired", "2026-12-01"), sig("z", "records", "2026-12-01"),
      sig("old", "licence_suspended", "2026-11-21"),
    ]);
    expect(featuredRaid(g)?.slug).toBe("n");
    expect(featuredRaid([])).toBeNull();
  });
});
