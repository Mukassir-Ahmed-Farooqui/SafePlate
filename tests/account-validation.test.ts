import { describe, expect, it } from "vitest";
import { credentialsSchema, deleteAccountSchema, passwordSchema, profileUpdateSchema } from "@/lib/validation";

describe("passwordSchema", () => {
  it.each(["chai2026hyd", "Biryani4ever", "a very long passphrase indeed"])("accepts %s", (p) => {
    expect(passwordSchema.safeParse(p).success).toBe(true);
  });
  it.each(["short1", "onlyletters", "aaaaaaaaaa", "password123", "12345678", "x".repeat(73)])("rejects %s", (p) => {
    expect(passwordSchema.safeParse(p).success).toBe(false);
  });
});

describe("credentialsSchema", () => {
  it("normalises the email and rejects extra keys", () => {
    expect(credentialsSchema.parse({ email: " Me@Example.COM ", password: "chai2026hyd" }).email).toBe("me@example.com");
    expect(credentialsSchema.safeParse({ email: "me@example.com", password: "chai2026hyd", role: "admin" }).success).toBe(false);
  });
});

describe("profileUpdateSchema", () => {
  it("accepts nullable settings and rejects role or unknown languages", () => {
    expect(profileUpdateSchema.safeParse({ displayName: "Ravi", homeAreaId: null, preferredLocale: "te" }).success).toBe(true);
    expect(profileUpdateSchema.safeParse({ displayName: "Ravi", homeAreaId: null, preferredLocale: "fr" }).success).toBe(false);
    expect(profileUpdateSchema.safeParse({ displayName: "Ravi", homeAreaId: null, preferredLocale: null, role: "admin" }).success).toBe(false);
  });
});

describe("deleteAccountSchema", () => {
  it("needs the literal confirmation word", () => {
    expect(deleteAccountSchema.safeParse({ confirm: "DELETE" }).success).toBe(true);
    expect(deleteAccountSchema.safeParse({ confirm: "delete" }).success).toBe(false);
  });
});
