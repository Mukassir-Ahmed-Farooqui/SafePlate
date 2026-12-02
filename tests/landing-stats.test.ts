import { describe, expect, it } from "vitest";
import seed from "../data/seed.json";
import { demoRepo } from "@/lib/data/demo";

describe("demo landingStats", () => {
  it("counts only real (non-demo) rows", async () => {
    const s = await demoRepo.landingStats(new Date("2026-11-25T06:00:00Z"));
    expect(s.restaurants).toBe(seed.restaurants.filter((r) => !r.is_demo).length);
    expect(s.signals).toBe(seed.signals.filter((x) => !x.is_demo && x.status !== "retracted").length);
    expect(s.sources).toBeGreaterThan(0);
    expect(s.sources).toBeLessThanOrEqual(seed.sources.length);
    expect(s.latest_on).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
  it("counts suspended outlets in the current month only", async () => {
    const nov = await demoRepo.landingStats(new Date("2026-11-25T06:00:00Z"));
    const ids = new Set(seed.signals.filter((x) => !x.is_demo && x.category === "licence_suspended" && x.observed_on >= "2026-11-01" && x.observed_on < "2026-12-01").map((x) => x.restaurant_id));
    expect(nov.suspensions_this_month).toBe(ids.size);
  });
});
