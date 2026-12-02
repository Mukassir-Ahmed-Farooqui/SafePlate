import { describe, expect, it } from "vitest";
import { repeatOffenders } from "@/lib/signals/repeat";
import type { FeedSignal } from "@/lib/data/models";

const sig = (slug: string, category: FeedSignal["category"], observed_on: string, extra: Partial<FeedSignal> = {}): FeedSignal => ({
  id: `${slug}-${category}-${observed_on}`, restaurant_id: slug, category, trust_tier: "verified", observed_on, summary: "", status: "active",
  authority: null, hygiene_score_pct: null, sources: [], corrective: null, responses: [], is_demo: false,
  restaurant: { slug, name: slug, area: "Charminar", area_slug: "charminar" }, ...extra,
});

describe("repeatOffenders", () => {
  it("needs actions on two different dates, not two findings on one day", () => {
    expect(repeatOffenders([sig("a", "pests", "2026-12-01"), sig("a", "licence_suspended", "2026-12-01")])).toEqual([]);
    const [o] = repeatOffenders([sig("a", "pests", "2026-12-01"), sig("a", "licence_suspended", "2026-12-01"), sig("a", "notice", "2026-09-02")]);
    expect(o.actions).toEqual([
      { date: "2026-09-02", categories: ["notice"], tier: "verified" },
      { date: "2026-12-01", categories: ["pests", "licence_suspended"], tier: "verified" },
    ]);
    expect(o.suspensions).toBe(1);
  });
  it("never lists a place on allegations alone, and labels an alleged date", () => {
    const alleged = { trust_tier: "alleged" as const };
    expect(repeatOffenders([sig("a", "pests", "2026-12-01", alleged), sig("a", "notice", "2026-09-01", alleged)])).toEqual([]);
    const [o] = repeatOffenders([sig("a", "pests", "2026-12-01", { trust_tier: "corroborated" }), sig("a", "notice", "2026-09-01", alleged)]);
    expect(o.actions.map((a) => a.tier)).toEqual(["alleged", "corroborated"]);
  });
  it("ignores retractions, clean inspections and illness reports", () => {
    expect(repeatOffenders([
      sig("a", "pests", "2026-12-01"),
      sig("a", "rotten", "2026-09-01", { status: "retracted" }),
      sig("a", "inspection_pass", "2026-08-01"),
      sig("a", "sickness", "2026-07-01"),
    ])).toEqual([]);
  });
  it("ranks by number of action dates, then by the most recent", () => {
    const r = repeatOffenders([
      sig("b", "pests", "2026-01-01"), sig("b", "notice", "2026-02-01"),
      sig("c", "pests", "2026-03-01"), sig("c", "notice", "2026-11-01"),
      sig("d", "pests", "2025-01-01"), sig("d", "notice", "2025-06-01"), sig("d", "records", "2025-09-01"),
    ]);
    expect(r.map((o) => o.slug)).toEqual(["d", "c", "b"]);
  });
});
