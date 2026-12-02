import { describe, expect, it } from "vitest";
import { shareStatus, whatsappShareUrl } from "@/lib/share";

const base = { name: "Nimrah Cafe and Bakery", area: "Charminar", score: 84.4, band: "high_risk" as const, active_suspension: true, last_suspended_on: "2026-12-01", cleared_on: null };

describe("share text", () => {
  it("leads with a live suspension", () => {
    expect(shareStatus(base)).toBe("Licence suspended 1 Dec 2026 · Score 84");
  });
  it("says when a suspension was cleared", () => {
    expect(shareStatus({ ...base, active_suspension: false, cleared_on: "2026-12-20" })).toBe("Cleared after re-inspection 20 Dec 2026 · Score 84");
  });
  it("never shows a score for a place with no records", () => {
    expect(shareStatus({ ...base, band: "no_data", active_suspension: false, last_suspended_on: null })).toBe("No record yet");
  });
  it("builds an encoded wa.me link that carries the profile URL", () => {
    const url = whatsappShareUrl(base, "https://safeplate-hyderabad.vercel.app/r/nimrah-cafe-bakery-charminar");
    expect(url.startsWith("https://wa.me/?text=")).toBe(true);
    expect(decodeURIComponent(url.split("text=")[1])).toContain("Nimrah Cafe and Bakery, Charminar: Licence suspended 1 Dec 2026 · Score 84");
    expect(decodeURIComponent(url.split("text=")[1])).toContain("/r/nimrah-cafe-bakery-charminar");
  });
});
