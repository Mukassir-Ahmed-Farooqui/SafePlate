import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { revocationDecisionSchema, revocationOrderSchema } from "@/lib/validation";

const id = "9f695f49-539f-5235-a10a-8eadd4b954d6";
const sql = readFileSync("supabase/migrations/0015_revocation_orders.sql", "utf8");

describe("suspension-revocation orders", () => {
  it("approval needs an https official source; rejection does not", () => {
    expect(revocationDecisionSchema.safeParse({ actionId: id, approve: true }).success).toBe(false);
    expect(revocationDecisionSchema.safeParse({ actionId: id, approve: true, sourceUrl: "http://example.gov.in/x" }).success).toBe(false);
    expect(revocationDecisionSchema.safeParse({ actionId: id, approve: true, sourceUrl: "https://foscos.fssai.gov.in/order/1" }).success).toBe(true);
    expect(revocationDecisionSchema.safeParse({ actionId: id, approve: false }).success).toBe(true);
  });
  it("owner uploads go through the private corrective folder only", () => {
    const ok = { signalId: id, description: "Order No. 12 of 1 Dec 2026", proofPath: `corrective/${id}/${id}.pdf` };
    expect(revocationOrderSchema.safeParse(ok).success).toBe(true);
    expect(revocationOrderSchema.safeParse({ ...ok, proofPath: `report/${id}/${id}.pdf` }).success).toBe(false);
  });
  it("only an inspector or admin decides, and approval marks it verified (which clears the suspension)", () => {
    expect(sql).toContain("private.has_role('inspector', 'admin')");
    expect(sql).toContain("then 'verified' else 'rejected'");
    expect(sql).toContain("revocation orders are decided by an inspector or admin");
    expect(readFileSync("supabase/migrations/0014_clearance_by_authority.sql", "utf8")).toContain("c.status = 'verified'");
  });
});
