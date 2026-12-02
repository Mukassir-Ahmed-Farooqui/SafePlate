import { describe, expect, it } from "vitest";
import { DICTIONARIES, LOCALES } from "@/lib/i18n/dictionaries";

describe("UI dictionaries", () => {
  const keys = Object.keys(DICTIONARIES.en).sort();
  it.each(LOCALES)("%s has every English key, each non-empty", (l) => {
    expect(Object.keys(DICTIONARIES[l]).sort()).toEqual(keys);
    for (const k of keys) expect(DICTIONARIES[l][k as keyof typeof DICTIONARIES.en].trim(), `${l}.${k}`).not.toBe("");
  });
});
