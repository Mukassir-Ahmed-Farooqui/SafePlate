import { describe, expect, it } from "vitest";
import { deriveTrustTier } from "@/lib/scoring/trust";
import { checkExifGeo } from "@/lib/geo/exifCheck";
import { haversineMeters } from "@/lib/geo/distance";
import { detectOutbreaks } from "@/lib/geo/outbreak";
import { rankForInspection, riskScore } from "@/lib/scoring/risk";

describe("trust tiers", () => {
  it("official source => verified", () => {
    expect(deriveTrustTier({ sources: [{ kind: "official", publisher: "CFS" }] })).toBe("verified");
  });
  it("two independent publishers => corroborated, same publisher twice => alleged", () => {
    expect(deriveTrustTier({ sources: [{ kind: "news", publisher: "A" }, { kind: "social", publisher: "B" }] })).toBe("corroborated");
    expect(deriveTrustTier({ sources: [{ kind: "news", publisher: "A" }, { kind: "news", publisher: " a " }] })).toBe("alleged");
  });
  it("geo-verified citizen photo => corroborated", () => {
    expect(deriveTrustTier({ sources: [], geoVerifiedReport: true })).toBe("corroborated");
  });
});

describe("EXIF geo check", () => {
  const rest = { lat: 17.4483, lng: 78.3915, location_precision: "exact" as const };
  const now = new Date("2026-11-28T10:00:00Z");
  it("passes within 200 m", () => {
    expect(checkExifGeo({ lat: 17.4490, lng: 78.3920, takenAt: new Date("2026-11-27") }, rest, now).result).toBe("pass");
  });
  it("fails beyond 200 m", () => {
    expect(checkExifGeo({ lat: 17.46, lng: 78.40 }, rest, now).result).toBe("fail");
  });
  it("reports missing GPS", () => {
    expect(checkExifGeo({}, rest, now).result).toBe("no_exif");
  });
  it("rejects stale or future photos", () => {
    expect(checkExifGeo({ lat: 17.4483, lng: 78.3915, takenAt: new Date("2026-10-01") }, rest, now).result).toBe("fail");
    expect(checkExifGeo({ lat: 17.4483, lng: 78.3915, takenAt: new Date("2026-12-10") }, rest, now).result).toBe("fail");
  });
  it("haversine is sane (~1.11 km per 0.01° latitude)", () => {
    expect(haversineMeters({ lat: 17.4, lng: 78.4 }, { lat: 17.41, lng: 78.4 })).toBeGreaterThan(1100);
    expect(haversineMeters({ lat: 17.4, lng: 78.4 }, { lat: 17.41, lng: 78.4 })).toBeLessThan(1120);
  });
});

describe("outbreak detection", () => {
  const now = new Date("2026-11-28T12:00:00Z");
  const rep = (id: string, lat: number, hoursAgo: number, restaurant = "r1") => ({
    id, restaurant_id: restaurant, lat, lng: 78.45, created_at: new Date(now.getTime() - hoursAgo * 3.6e6).toISOString(),
  });
  it("flags 3 sickness reports within 2 km in 48 h", () => {
    const c = detectOutbreaks([rep("a", 17.4375, 30), rep("b", 17.4380, 20, "r2"), rep("c", 17.445, 2)], { now });
    expect(c).toHaveLength(1);
    expect(c[0].count).toBe(3);
    expect(c[0].restaurant_ids.sort()).toEqual(["r1", "r2"]);
  });
  it("ignores reports older than 48 h or farther than 2 km", () => {
    expect(detectOutbreaks([rep("a", 17.4375, 60), rep("b", 17.438, 20), rep("c", 17.439, 2)], { now })).toHaveLength(0);
    expect(detectOutbreaks([rep("a", 17.40, 3), rep("b", 17.438, 2), rep("c", 17.48, 1)], { now })).toHaveLength(0);
  });
});

describe("inspect-next ranking", () => {
  const base = { restaurant_id: "x", score: 90, last_inspection_on: "2026-11-01", recent_alleged_or_corroborated_30d: 0,
    recent_sickness_reports_7d: 0, in_active_outbreak: false, licence_suspended_recently: false };
  const asOf = new Date("2026-11-28");
  it("puts outbreak restaurants first", () => {
    const ranked = rankForInspection([{ ...base, restaurant_id: "calm" }, { ...base, restaurant_id: "sick", in_active_outbreak: true, recent_sickness_reports_7d: 2 }], asOf);
    expect(ranked[0].restaurant_id).toBe("sick");
  });
  it("never-inspected places get the full staleness weight", () => {
    expect(riskScore({ ...base, last_inspection_on: null }, asOf)).toBe(40);
  });
});
