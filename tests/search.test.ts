import { describe, expect, it } from "vitest";
import { orSafe } from "@/lib/data/search";

describe("orSafe", () => {
  it("keeps plain area and name text", () => {
    expect(orSafe("Kukatpally")).toBe("Kukatpally");
    expect(orSafe("  Banjara   Hills ")).toBe("Banjara Hills");
  });
  it("strips characters that would break a PostgREST or() filter", () => {
    expect(orSafe("a,b),area.eq.x")).toBe("a b area.eq.x");
    expect(orSafe('"x"*:(y)')).toBe("x y");
  });
  it("escapes LIKE wildcards", () => {
    expect(orSafe("50%_off")).toBe("50\\%\\_off");
  });
  it("returns empty for punctuation only", () => {
    expect(orSafe(",()")).toBe("");
  });
});
