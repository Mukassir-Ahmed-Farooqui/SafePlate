import { describe, expect, it } from "vitest";
import { DICTIONARIES, LOCALES } from "@/lib/i18n/dictionaries";
import { LANDING } from "@/lib/i18n/landing";

describe("UI dictionaries", () => {
  const keys = Object.keys(DICTIONARIES.en).sort();
  it.each(LOCALES)("%s has every English key, each non-empty", (l) => {
    expect(Object.keys(DICTIONARIES[l]).sort()).toEqual(keys);
    for (const k of keys) expect(DICTIONARIES[l][k as keyof typeof DICTIONARIES.en].trim(), `${l}.${k}`).not.toBe("");
  });
});

describe("landing copy", () => {
  const keys = Object.keys(LANDING.en).sort();
  it.each(LOCALES)("%s has every key and the same number of FAQ entries", (l) => {
    expect(Object.keys(LANDING[l]).sort()).toEqual(keys);
    expect(LANDING[l].faq).toHaveLength(LANDING.en.faq.length);
    for (const { q, a } of LANDING[l].faq) expect(q.trim() && a.trim()).toBeTruthy();
  });
});
