import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { verifyTurnstileWith } = await import("@/lib/server/turnstile");

afterEach(() => vi.restoreAllMocks());

describe("Turnstile without keys (pre-production)", () => {
  it("skips the check and warns once", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    expect(await verifyTurnstileWith({ demo: false }, undefined, null)).toBe("ok");
    expect(await verifyTurnstileWith({ demo: false }, undefined, null)).toBe("ok");
    expect(warn).toHaveBeenCalledTimes(1);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
  it("fails closed when only the site key is set", async () => {
    expect(await verifyTurnstileWith({ siteKey: "0x4AAA", demo: false }, "tok", null)).toBe("not_configured");
  });
});

describe("Turnstile with keys", () => {
  const cfg = { siteKey: "0x4AAA", secret: "0x4BBB", demo: false };
  it("rejects a missing token without calling Cloudflare", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    expect(await verifyTurnstileWith(cfg, undefined, null)).toBe("invalid");
    expect(fetchSpy).not.toHaveBeenCalled();
  });
  it("passes only when Cloudflare says success", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(Response.json({ success: true })).mockResolvedValueOnce(Response.json({ success: false }));
    expect(await verifyTurnstileWith(cfg, "good", "1.2.3.4")).toBe("ok");
    expect(await verifyTurnstileWith(cfg, "bad", "1.2.3.4")).toBe("invalid");
  });
  it("treats a network failure as invalid", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(new Error("down"));
    expect(await verifyTurnstileWith(cfg, "tok", null)).toBe("invalid");
  });
});
