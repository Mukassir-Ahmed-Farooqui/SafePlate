import { describe, expect, it } from "vitest";
import { dHashFromGray, hammingDistanceHex, isNearDuplicate } from "@/lib/security/imageHash";
import { sniffMime, stripMetadata, ImageFormatError } from "@/lib/security/imageMeta";
import { MemoryRateLimiter } from "@/lib/security/memoryRateLimiter";
import { authCallbackUrl, canAccess, safeNextPath } from "@/lib/auth/roles";
import { reportSchema, takedownSchema } from "@/lib/validation";

describe("image dedupe", () => {
  it("hamming distance and near-duplicate threshold", () => {
    expect(hammingDistanceHex("ffffffffffffffff", "fffffffffffffff0")).toBe(4);
    expect(isNearDuplicate("ffffffffffffffff", "fffffffffffffff0")).toBe(true);
    expect(isNearDuplicate("ffffffffffffffff", "0000000000000000")).toBe(false);
    expect(isNearDuplicate(null, "00")).toBe(false);
  });
  it("dHash is deterministic", () => {
    const gray = Array.from({ length: 72 }, (_, i) => (i * 37) % 255);
    expect(dHashFromGray(gray)).toMatch(/^[0-9a-f]{16}$/);
    expect(dHashFromGray(gray)).toBe(dHashFromGray([...gray]));
  });
});

const jpegWithExif = () => {
  const app1 = [0xff, 0xe1, 0x00, 0x0a, 0x45, 0x78, 0x69, 0x66, 0x00, 0x00, 0x47, 0x50]; // "Exif\0\0GP"
  const dqt = [0xff, 0xdb, 0x00, 0x04, 0x01, 0x02];
  const sos = [0xff, 0xda, 0x00, 0x02, 0x11, 0x22, 0x33, 0xff, 0xd9];
  return Uint8Array.from([0xff, 0xd8, ...app1, ...dqt, ...sos]);
};

describe("metadata stripping", () => {
  it("sniffs by magic bytes, not by name", () => {
    expect(sniffMime(jpegWithExif())).toBe("image/jpeg");
    expect(sniffMime(new TextEncoder().encode("%PDF-1.7"))).toBe("application/pdf");
    expect(sniffMime(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
  });
  it("removes JPEG APP1/EXIF but keeps image data", () => {
    const out = stripMetadata(jpegWithExif());
    const s = Array.from(out);
    expect(s.includes(0xe1)).toBe(false);
    expect(out.length).toBe(jpegWithExif().length - 12);
    expect(s.slice(-2)).toEqual([0xff, 0xd9]);
  });
  it("drops JPEG data after EOI (phone MPF secondary images carry their own EXIF/GPS) and non-essential APPn", () => {
    const seg = (m: number, data: number[]) => [0xff, m, 0x00, data.length + 2, ...data];
    const icc = seg(0xe2, [...Array.from(new TextEncoder().encode("ICC_PROFILE")), 0, 1, 1]);
    const mpf = seg(0xe2, [...Array.from(new TextEncoder().encode("MPF")), 0, 7]);
    const scan1 = [...seg(0xda, [1]), 0x10, 0xff, 0x00, 0x20, 0xff, 0xd0, 0x30]; // stuffing + restart stay inside the scan
    const dht = seg(0xc4, [9]);
    const scan2 = [...seg(0xda, [2]), 0x40];
    const secondary = [0xff, 0xd8, ...seg(0xe1, Array.from(new TextEncoder().encode("Exif\0\0GPS"))), 0xff, 0xd9];
    const jpeg = Uint8Array.from([0xff, 0xd8, ...icc, ...mpf, ...scan1, ...dht, ...scan2, 0xff, 0xd9, ...secondary]);
    const out = Array.from(stripMetadata(jpeg));
    const expected = [0xff, 0xd8, ...icc, ...scan1, ...dht, ...scan2, 0xff, 0xd9];
    expect(out).toEqual(expected);
    expect(new TextDecoder("latin1").decode(Uint8Array.from(out)).includes("GPS")).toBe(false);
  });
  it("rejects a JPEG without an end-of-image marker", () => {
    expect(() => stripMetadata(Uint8Array.from([0xff, 0xd8, 0xff, 0xda, 0x00, 0x02, 0x11]))).toThrow(ImageFormatError);
  });
  it("removes PNG text/eXIf chunks", () => {
    const chunk = (type: string, data: number[]) => {
      const len = [0, 0, 0, data.length];
      return [...len, ...Array.from(new TextEncoder().encode(type)), ...data, 0, 0, 0, 0];
    };
    const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, ...chunk("IHDR", [1, 2, 3]), ...chunk("eXIf", [9, 9]), ...chunk("tEXt", [7]), ...chunk("IEND", [])]);
    const out = stripMetadata(png);
    const txt = new TextDecoder("latin1").decode(out);
    expect(txt.includes("eXIf")).toBe(false);
    expect(txt.includes("tEXt")).toBe(false);
    expect(txt.includes("IHDR")).toBe(true);
  });
  it("removes WebP EXIF chunk and fixes RIFF size", () => {
    const le = (n: number) => [n & 255, (n >> 8) & 255, (n >> 16) & 255, (n >> 24) & 255];
    const ch = (t: string, d: number[]) => [...Array.from(new TextEncoder().encode(t)), ...le(d.length), ...d, ...(d.length % 2 ? [0] : [])];
    const body = [...Array.from(new TextEncoder().encode("WEBP")), ...ch("VP8X", [0x08, 0, 0, 0, 0, 0, 0, 0, 0, 0]), ...ch("VP8 ", [1, 2]), ...ch("EXIF", [5, 5, 5])];
    const webp = Uint8Array.from([...Array.from(new TextEncoder().encode("RIFF")), ...le(body.length), ...body]);
    const out = stripMetadata(webp);
    const txt = new TextDecoder("latin1").decode(out);
    expect(txt.includes("EXIF")).toBe(false);
    const riff = out[4] | (out[5] << 8) | (out[6] << 16) | (out[7] << 24);
    expect(riff).toBe(out.length - 8);
    expect(out[20] & 0x08).toBe(0);
  });
  it("rejects corrupt/unsupported input", () => {
    expect(() => stripMetadata(new Uint8Array([1, 2, 3]))).toThrow(ImageFormatError);
    expect(() => stripMetadata(Uint8Array.from([0xff, 0xd8, 0xff, 0xe1, 0xff, 0xff]))).toThrow(ImageFormatError);
  });
});

describe("rate limiter", () => {
  it("blocks after the limit and resets after the window", () => {
    const rl = new MemoryRateLimiter(2, 1000);
    expect(rl.check("ip", 0).ok).toBe(true);
    expect(rl.check("ip", 1).ok).toBe(true);
    expect(rl.check("ip", 2).ok).toBe(false);
    expect(rl.check("other", 2).ok).toBe(true);
    expect(rl.check("ip", 1001).ok).toBe(true);
  });
  it("refuses a zero/negative configuration instead of silently allowing everything", () => {
    expect(() => new MemoryRateLimiter(0, 1000)).toThrow();
    expect(() => new MemoryRateLimiter(5, 0)).toThrow();
  });
});

describe("authz helpers", () => {
  it("portal role matrix", () => {
    expect(canAccess("citizen", "/admin")).toBe(false);
    expect(canAccess("moderator", "/admin/queue")).toBe(true);
    expect(canAccess("owner", "/inspector")).toBe(false);
    expect(canAccess("inspector", "/inspector/field")).toBe(true);
    expect(canAccess(null, "/owner")).toBe(false);
    expect(canAccess(null, "/r/some-place")).toBe(true);
    expect(canAccess("citizen", "/administrator-notes")).toBe(true); // prefix must be a path segment
  });
  it("blocks open redirects", () => {
    expect(safeNextPath("//evil.com")).toBe("/");
    expect(safeNextPath("https://evil.com")).toBe("/");
    expect(safeNextPath("/\\evil.com")).toBe("/");
    expect(safeNextPath("/owner")).toBe("/owner");
  });
  it("blocks open redirects that URL parsers normalise (tab, newline, backslash)", () => {
    for (const bad of ["/\t/evil.com", "/\n/evil.com", "/\r\n/evil.com", "/x\\..\\\\evil.com", "/\u0000/evil.com"]) {
      expect(safeNextPath(bad)).toBe("/");
    }
    expect(safeNextPath("/r/hotel-ashoka?tab=signals#history")).toBe("/r/hotel-ashoka?tab=signals#history");
  });
});

describe("input validation", () => {
  const valid = { restaurantId: "6f1b8a52-58f0-4c43-9a43-0b5d1d0a7c11", category: "pests", description: "Cockroach on the counter",
    isSickness: false, showName: false, consent: true };
  it("accepts a valid report and rejects unknown keys / path traversal", () => {
    expect(reportSchema.safeParse(valid).success).toBe(true);
    expect(reportSchema.safeParse({ ...valid, status: "approved" }).success).toBe(false);
    expect(reportSchema.safeParse({ ...valid, photoPath: "report/../../etc/passwd" }).success).toBe(false);
    expect(reportSchema.safeParse({ ...valid, deviceLat: 28.6 }).success).toBe(false); // outside Hyderabad
  });
  it("takedown requires a real email and reason", () => {
    expect(takedownSchema.safeParse({ name: "A B", email: "nope", relationship: "other", targetUrl: "/r/x", reason: "short" }).success).toBe(false);
  });
});

describe("authCallbackUrl", () => {
  it("lands on our callback and keeps next same-site", () => {
    expect(authCallbackUrl("https://safeplate-hyderabad.vercel.app", "/auth/reset")).toBe("https://safeplate-hyderabad.vercel.app/auth/callback?next=%2Fauth%2Freset");
    expect(authCallbackUrl("https://safeplate-hyderabad.vercel.app", "//evil.com")).toBe("https://safeplate-hyderabad.vercel.app/auth/callback?next=%2F");
  });
});
