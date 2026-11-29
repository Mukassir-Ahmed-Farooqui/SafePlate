import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("server env", () => {
  it("treats .env.example placeholders as unset so secrets fail closed", async () => {
    vi.stubEnv("CRON_SECRET", "change-me-to-a-long-random-string");
    vi.stubEnv("IP_HASH_SALT", "change-me-to-a-long-random-string");
    const { serverEnv } = await import("@/lib/server/env");
    expect(serverEnv.CRON_SECRET).toBeUndefined();
    expect(serverEnv.IP_HASH_SALT).toBeUndefined();
  });
  it("keeps real secrets", async () => {
    vi.stubEnv("CRON_SECRET", "0123456789abcdef0123456789abcdef");
    const { serverEnv } = await import("@/lib/server/env");
    expect(serverEnv.CRON_SECRET).toBe("0123456789abcdef0123456789abcdef");
  });
});
