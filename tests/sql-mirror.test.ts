import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { CORRECTIVE_RECOVERY, SEVERITY, TRUST_WEIGHT } from "@/lib/scoring/constants";

const sql = readFileSync(path.join(__dirname, "../supabase/migrations/0002_scoring.sql"), "utf8");
const caseMap = (fn: string) => {
  const body = sql.slice(sql.indexOf(`function public.${fn}`));
  const block = body.slice(0, body.indexOf("$$;"));
  return Object.fromEntries([...block.matchAll(/when '(\w+)' then ([\d.]+)/g)].map((m) => [m[1], Number(m[2])]));
};

describe("SQL scoring mirrors TypeScript", () => {
  it("severities match", () => expect(caseMap("category_severity")).toEqual(SEVERITY));
  it("trust weights match", () => expect(caseMap("trust_weight")).toEqual(TRUST_WEIGHT));
  it("corrective recovery matches (non-listed statuses recover 0)", () => {
    const m = caseMap("corrective_recovery");
    for (const [k, v] of Object.entries(CORRECTIVE_RECOVERY)) expect(m[k] ?? 0).toBe(v);
  });
  it("decay constant is 90 days in both", () => expect(sql).toContain("exp(-d.days / 90.0)"));
});
