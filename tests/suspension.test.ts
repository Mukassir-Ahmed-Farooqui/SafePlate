import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { suspensionBadge, suspensionBadgeText, suspensionState } from "@/lib/signals/suspension";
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

describe("suspensionBadge (honest badge)", () => {
  const ist = (d: string, hhmm = "10:00") => new Date(`${d}T${hhmm}:00+05:30`);
  const t = { suspendedOn: "Licence suspended {date}", suspendedUnconfirmed: "Suspended {date} · current status unconfirmed" };
  it("states the suspension for the first 14 days (day 0 to day 13)", () => {
    expect(suspensionBadge(true, "2026-12-01", ist("2026-12-02"))).toEqual({ kind: "suspended", on: "2026-12-01" });
    expect(suspensionBadge(true, "2026-12-01", ist("2026-12-14", "23:59"))?.kind).toBe("suspended");
  });
  it("says the current status is unconfirmed from day 14 without a clearance", () => {
    expect(suspensionBadge(true, "2026-12-01", ist("2026-12-15", "00:01"))?.kind).toBe("unconfirmed");
    expect(suspensionBadgeText(suspensionBadge(true, "2026-11-01", ist("2026-12-02"))!, t)).toBe("Suspended 1 Nov 2026 · current status unconfirmed");
  });
  it("counts India-time calendar days, not UTC", () => {
    // 00:30 IST on 15 Dec is still 14 Dec in UTC.
    expect(suspensionBadge(true, "2026-12-01", ist("2026-12-15", "00:30"))?.kind).toBe("unconfirmed");
    expect(suspensionBadge(true, "2026-12-01", ist("2026-12-14", "23:30"))?.kind).toBe("suspended");
  });
  it("shows nothing for a cleared or expired suspension", () => {
    expect(suspensionBadge(false, "2026-12-01", ist("2026-12-02"))).toBeNull();
    expect(suspensionBadge(true, null, ist("2026-12-02"))).toBeNull();
  });
  it("renders the Nimrah case (suspended 1 Dec 2026) as a plain suspension today", () => {
    expect(suspensionBadgeText(suspensionBadge(true, "2026-12-01", ist("2026-12-02"))!, t)).toBe("Licence suspended 1 Dec 2026");
  });
});
