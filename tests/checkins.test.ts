import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { checkinLines, checkinRadius } from "@/lib/signals/checkins";
import { CHECKIN } from "@/lib/i18n/ns/checkin";
import { riskScore } from "@/lib/scoring/risk";
import { checkinSchema } from "@/lib/validation";

const sql = readFileSync("supabase/migrations/0012_open_checkins.sql", "utf8");

describe("check-in rules mirror migration 0012", () => {
  it("uses 150 m for exact pins and 500 m for locality pins", () => {
    expect(checkinRadius("exact")).toBe(150);
    expect(checkinRadius("locality")).toBe(500);
    expect(sql).toContain("(case when r.location_precision = 'locality' then 500 else 150 end)");
  });
  it("allows one check-in per user and outlet every 6 hours", () => {
    expect(sql).toContain("c.created_at > now() - interval '6 hours'");
  });
  it("flags an outlet at 2+ distinct openers within 48 h during a live suspension", () => {
    expect(sql).toContain("having count(distinct c.user_id) >= 2");
    expect(sql).toContain("interval '48 hours'");
    expect(sql).toContain("cl.status = 'active' and cl.cleared_on is null");
  });
  it("never writes signals, so the score and trust tiers cannot move", () => {
    const body = sql.slice(sql.indexOf("create or replace function public.record_checkin"), sql.indexOf("create or replace view public.checkin_summary"));
    expect(body).not.toMatch(/insert into public\.signals|update public\.signals/);
  });
  it("adds 40 to the inspect-next risk, in SQL and in TypeScript", () => {
    const base = { restaurant_id: "x", score: 100, last_inspection_on: null, recent_alleged_or_corroborated_30d: 0, recent_sickness_reports_7d: 0, in_active_outbreak: false, licence_suspended_recently: true };
    expect(riskScore({ ...base, open_while_suspended: true }) - riskScore(base)).toBe(40);
    expect(sql).toContain("case when b.open_susp then 40 else 0 end");
  });
});

describe("public check-in lines", () => {
  const t = CHECKIN.en;
  it("counts people, singular and plural", () => {
    expect(checkinLines({ open_24h: 3, closed_24h: 0, closed_today: 0 }, t)).toEqual(["Seen open by 3 people in the last 24 h"]);
    expect(checkinLines({ open_24h: 1, closed_24h: 1, closed_today: 1 }, t)).toEqual(["Seen open by 1 person in the last 24 h", "Reported closed today"]);
    expect(checkinLines(null, t)).toEqual([]);
  });
});

describe("check-in input", () => {
  const ok = { restaurantId: "9f695f49-539f-5235-a10a-8eadd4b954d6", isOpen: true, lat: 17.43, lng: 78.44 };
  it("requires a Hyderabad position and rejects extra keys", () => {
    expect(checkinSchema.safeParse(ok).success).toBe(true);
    expect(checkinSchema.safeParse({ ...ok, lat: undefined }).success).toBe(false);
    expect(checkinSchema.safeParse({ ...ok, lat: 28.6 }).success).toBe(false);
    expect(checkinSchema.safeParse({ ...ok, userId: "x" }).success).toBe(false);
  });
  it("only accepts a photo path in the checkin folder", () => {
    expect(checkinSchema.safeParse({ ...ok, photoPath: "report/9f695f49-539f-5235-a10a-8eadd4b954d6/9f695f49-539f-5235-a10a-8eadd4b954d6.jpg" }).success).toBe(false);
  });
});
