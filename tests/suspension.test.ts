import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { suspensionState } from "@/lib/signals/suspension";
import type { Signal } from "@/lib/types";

type S = Parameters<typeof suspensionState>[0][number];
const s = (category: Signal["category"], observed_on: string, extra: Partial<S> = {}): S => ({ id: `${category}-${observed_on}`, category, status: "active", observed_on, corrective: null, ...extra });
const now = new Date("2026-12-02T06:00:00Z");

describe("suspensionState (mirror of migration 0011)", () => {
  it("is active until something clears it", () => {
    expect(suspensionState([s("licence_suspended", "2026-12-01")], now)).toEqual({ active: true, last_suspended_on: "2026-12-01", cleared_on: null });
  });
  it("is cleared by a later clean inspection", () => {
    expect(suspensionState([s("licence_suspended", "2026-11-21"), s("inspection_pass", "2026-11-30")], now))
      .toEqual({ active: false, last_suspended_on: "2026-11-21", cleared_on: "2026-11-30" });
  });
  it("is cleared by a verified corrective action on the suspension, not by a merely submitted one", () => {
    const fix = (status: "submitted" | "verified") => ({ id: "c", signal_id: "x", description: "", status, proof_url: null, created_at: "2026-11-28T09:00:00Z" });
    expect(suspensionState([s("licence_suspended", "2026-11-21", { corrective: fix("verified") })], now).cleared_on).toBe("2026-11-28");
    expect(suspensionState([s("licence_suspended", "2026-11-21", { corrective: fix("submitted") })], now).active).toBe(true);
  });
  it("ignores an inspection before the suspension and retracted passes", () => {
    const r = suspensionState([s("inspection_pass", "2026-10-01"), s("licence_suspended", "2026-11-21"), s("inspection_pass", "2026-11-25", { status: "retracted" })], now);
    expect(r.active).toBe(true);
  });
  it("expires after 180 days without being 'cleared'", () => {
    expect(suspensionState([s("licence_suspended", "2026-05-01")], now)).toEqual({ active: false, last_suspended_on: "2026-05-01", cleared_on: null });
  });
  it("matches the SQL rule's two clearing paths", () => {
    const sql = readFileSync("supabase/migrations/0011_reopen_tracker.sql", "utf8");
    expect(sql).toContain("p.category = 'inspection_pass'");
    expect(sql).toContain("c.status = 'verified'");
    expect(sql).toContain("current_date - 180");
  });
});
