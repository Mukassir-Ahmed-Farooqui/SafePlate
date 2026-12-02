import { describe, expect, it } from "vitest";
import { attribution } from "@/lib/signals/attribution";
import type { Source } from "@/lib/types";

const src = (publisher: string): Source => ({ id: publisher, kind: "news", publisher, url: "https://example.org", title: "t", published_at: null });

describe("attribution", () => {
  it("prefers the recording authority", () => {
    expect(attribution({ authority: "TG SAFE", sources: [src("The Hindu")] })).toEqual({ kind: "authority", text: "TG SAFE" });
  });
  it("falls back to the publishers when authority is null (no dangling 'by .')", () => {
    expect(attribution({ authority: null, sources: [src("The Hindu"), src("Siasat"), src("The Hindu"), src("Telangana Today")] }))
      .toEqual({ kind: "reported", text: "The Hindu, Siasat and Telangana Today" });
    expect(attribution({ authority: "  ", sources: [src("Siasat")] })).toEqual({ kind: "reported", text: "Siasat" });
  });
  it("returns null when nothing is known", () => {
    expect(attribution({ authority: null, sources: [] })).toBeNull();
  });
});
