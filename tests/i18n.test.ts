import { describe, expect, it } from "vitest";
import { DICTIONARIES, LOCALES } from "@/lib/i18n/dictionaries";
import { LANDING } from "@/lib/i18n/landing";
import { fmt } from "@/lib/i18n/format";

/** Every leaf of a nested dictionary as "a.b.c" => value. */
function leaves(o: object, prefix = ""): Map<string, string> {
  const out = new Map<string, string>();
  for (const [k, v] of Object.entries(o)) {
    if (typeof v === "string") out.set(prefix + k, v);
    else for (const [kk, vv] of leaves(v as object, `${prefix}${k}.`)) out.set(kk, vv);
  }
  return out;
}
const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe("UI dictionaries", () => {
  const en = leaves(DICTIONARIES.en);
  it.each(LOCALES)("%s has every English key, each non-empty, with the same placeholders", (l) => {
    const d = leaves(DICTIONARIES[l]);
    expect([...d.keys()].sort()).toEqual([...en.keys()].sort());
    for (const [k, v] of d) {
      expect(v.trim(), `${l}.${k}`).not.toBe("");
      expect(placeholders(v), `${l}.${k} placeholders`).toEqual(placeholders(en.get(k)!));
    }
  });
  it.each(["hi", "te", "ur"] as const)("%s is actually translated (no English sentences left)", (l) => {
    const same = [...leaves(DICTIONARIES[l])].filter(([k, v]) => v === en.get(k) && /[a-z]{3,} [a-z]{3,}/i.test(v) && !/^\(?[A-Z0-9 ./()-]+\)?$/.test(v));
    expect(same.map(([k]) => k)).toEqual([]);
  });
});

describe("fmt", () => {
  it("fills placeholders and leaves unknown ones visible", () => {
    expect(fmt("Overdue by {h} h", { h: 22 })).toBe("Overdue by 22 h");
    expect(fmt("{a} {b}", { a: 1 })).toBe("1 {b}");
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
