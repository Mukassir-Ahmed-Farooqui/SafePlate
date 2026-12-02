import { describe, expect, it } from "vitest";
import { initials } from "@/lib/account/initials";

describe("initials", () => {
  it("uses the first and last word of the display name", () => {
    expect(initials("Mukassir Ahmed Farooqui", "x@y.z")).toBe("MF");
    expect(initials("  ravi ", null)).toBe("R");
  });
  it("handles non-Latin scripts without splitting a character", () => {
    expect(initials("రవి కుమార్", null)).toBe("రక");
    expect(initials("علی", null)).toBe("ع");
  });
  it("falls back to the email, then to ?", () => {
    expect(initials(null, "_sana.k@example.com")).toBe("S");
    expect(initials("", null)).toBe("?");
  });
});
