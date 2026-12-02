import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({ getSessionUser: async () => null }));

const { readJson, HttpError, requireVerifiedEmail } = await import("@/lib/server/api");

const req = (headers: Record<string, string>) =>
  new Request("https://safeplate.test/api/follows", { method: "POST", headers, body: JSON.stringify({ a: 1 }) });

describe("readJson (CSRF-relevant parsing)", () => {
  it("accepts same-origin application/json", async () => {
    await expect(readJson(req({ "content-type": "application/json; charset=utf-8", "sec-fetch-site": "same-origin" }))).resolves.toEqual({ a: 1 });
  });
  it("rejects a CORS-safelisted text/plain type that merely mentions application/json", async () => {
    await expect(readJson(req({ "content-type": "text/plain; x=application/json" }))).rejects.toBeInstanceOf(HttpError);
  });
  it("rejects requests the browser marks as cross-site", async () => {
    await expect(readJson(req({ "content-type": "application/json", "sec-fetch-site": "cross-site" }))).rejects.toMatchObject({ status: 403 });
  });
});

describe("requireVerifiedEmail", () => {
  it("blocks unconfirmed addresses with a 403 and lets confirmed ones through", () => {
    expect(() => requireVerifiedEmail({ emailVerified: false })).toThrow(HttpError);
    expect(() => requireVerifiedEmail({ emailVerified: true })).not.toThrow();
  });
});
