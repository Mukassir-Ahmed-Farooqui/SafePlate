import { describe, expect, it } from "vitest";
import { computeScore, decayFactor, deductionFor } from "@/lib/scoring/score";

const asOf = new Date("2026-11-28T12:00:00Z");
const sig = (o: Partial<Parameters<typeof deductionFor>[0]> = {}) => ({
  id: "s", category: "pests" as const, trust_tier: "verified" as const, observed_on: "2026-11-28", status: "active" as const, ...o,
});

describe("SafePlate score", () => {
  it("is 100 with no signals and reports no_data", () => {
    const r = computeScore([], asOf);
    expect(r.score).toBe(100);
    expect(r.band).toBe("no_data");
  });

  it("deducts severity × weight for a fresh verified pest finding", () => {
    expect(computeScore([sig()], asOf).score).toBe(90);
  });

  it("weights trust tiers 1.0 / 0.6 / 0.2", () => {
    expect(deductionFor(sig({ trust_tier: "corroborated" }), asOf).deduction).toBe(6);
    expect(deductionFor(sig({ trust_tier: "alleged" }), asOf).deduction).toBe(2);
  });

  it("decays with e^(-days/90)", () => {
    const d = deductionFor(sig({ category: "expired", observed_on: "2026-08-30" }), asOf); // 90 days
    expect(d.days_ago).toBe(90);
    expect(d.deduction).toBeCloseTo(7 * Math.exp(-1), 3);
    expect(decayFactor(0)).toBe(1);
  });

  it("recovers 30% for approved and 60% for inspector-verified corrective action", () => {
    expect(deductionFor(sig({ corrective_status: "approved" }), asOf).deduction).toBe(7);
    expect(deductionFor(sig({ corrective_status: "verified" }), asOf).deduction).toBe(4);
    expect(deductionFor(sig({ corrective_status: "submitted" }), asOf).deduction).toBe(10);
  });

  it("ignores retracted signals and never goes below 0", () => {
    expect(computeScore([sig({ status: "retracted" })], asOf).score).toBe(100);
    const many = Array.from({ length: 20 }, (_, i) => sig({ id: `s${i}` }));
    expect(computeScore(many, asOf).score).toBe(0);
  });

  it("does not deduct for inspection results and treats future dates as today", () => {
    expect(computeScore([sig({ category: "inspection_pass" })], asOf).score).toBe(100);
    expect(deductionFor(sig({ observed_on: "2026-12-05" }), asOf).days_ago).toBe(0);
  });

  it("assigns bands and confidence", () => {
    expect(computeScore([sig({ category: "records" })], asOf).band).toBe("good");
    expect(computeScore([sig(), sig({ id: "b", category: "dirty_storage" })], asOf).band).toBe("good"); // exactly 85
    expect(computeScore([sig(), sig({ id: "b", category: "rotten" })], asOf).band).toBe("caution");
    const r = computeScore([sig(), sig({ id: "b", category: "rotten" }), sig({ id: "c", category: "licence_suspended" }), sig({ id: "d", category: "expired" })], asOf);
    expect(r.band).toBe("high_risk");
    expect(r.confidence).toBe("high");
    expect(computeScore([sig({ trust_tier: "alleged" })], asOf).confidence).toBe("low");
  });
});
