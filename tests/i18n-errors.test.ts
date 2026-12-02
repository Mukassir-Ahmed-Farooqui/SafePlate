import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { ERRORS, errorCode } from "@/lib/i18n/ns/errors";

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : p.endsWith(".ts") ? [p] : [];
  });
}
// Machine-facing endpoints (open data API, cron, QR, Telegram webhook) answer in English only.
const MACHINE = /src\/app\/api\/(v1|cron|qr|telegram)\/|src\/lib\/server\/publicApi\.ts/;

describe("API error messages", () => {
  it("every message a browser-facing route can throw has a translation key", () => {
    const thrown = [...files("src/app/api"), ...files("src/lib/server")]
      .filter((f) => !MACHINE.test(f))
      .flatMap((f) => [...readFileSync(f, "utf8").matchAll(/new HttpError\(\d{3}, "([^"]+)"\)/g)].map((m) => m[1]));
    expect(thrown.length).toBeGreaterThan(20);
    expect(thrown.filter((m) => !errorCode(m))).toEqual([]);
  });
  it("maps a message to its key and back", () => {
    expect(errorCode("Please sign in first.")).toBe("sign_in");
    expect(ERRORS.hi.sign_in).not.toBe(ERRORS.en.sign_in);
  });
});
