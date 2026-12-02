import { describe, expect, it } from "vitest";
import { shareStatus, whatsappShareUrl } from "@/lib/share";

const base = { name: "Nimrah Cafe and Bakery", area: "Charminar", score: 84.4, band: "high_risk" as const, active_suspension: true, last_suspended_on: "2026-12-01", cleared_on: null };
const now = new Date("2026-12-02T06:00:00Z"); // 11:30 IST, the day after the order

describe("share text", () => {
  it("leads with a live suspension", () => {
    expect(shareStatus(base, "en", now)).toBe("Licence suspended 1 Dec 2026 · Score 84");
  });
  it("stops asserting the suspension after 14 days without a clearance", () => {
    expect(shareStatus(base, "en", new Date("2026-12-15T06:00:00Z"))).toBe("Suspended 1 Dec 2026 · current status unconfirmed · Score 84");
  });
  it("says when a suspension was cleared", () => {
    expect(shareStatus({ ...base, active_suspension: false, cleared_on: "2026-12-20" }, "en", now)).toBe("Cleared after re-inspection 20 Dec 2026 · Score 84");
  });
  it("never shows a score for a place with no records", () => {
    expect(shareStatus({ ...base, band: "no_data", active_suspension: false, last_suspended_on: null }, "en", now)).toBe("No record yet");
  });
  it("is written in the reader's language", () => {
    expect(shareStatus(base, "hi", now)).toBe("लाइसेंस निलंबित 1 दिस॰ 2026 · स्कोर 84");
  });
  it("builds an encoded wa.me link that carries the profile URL", () => {
    const url = whatsappShareUrl(base, "https://safeplate-hyderabad.vercel.app/r/nimrah-cafe-bakery-charminar", "en", now);
    expect(url.startsWith("https://wa.me/?text=")).toBe(true);
    expect(decodeURIComponent(url.split("text=")[1])).toContain("Nimrah Cafe and Bakery, Charminar: Licence suspended 1 Dec 2026 · Score 84");
    expect(decodeURIComponent(url.split("text=")[1])).toContain("/r/nimrah-cafe-bakery-charminar");
  });
});
