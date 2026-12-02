import type { Locale } from "./dictionaries";

/** Fills `{name}` placeholders. Unknown placeholders are left as they are, so a missing value is visible. */
export function fmt(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

/** Intl locale per UI language. Digits stay Latin everywhere so scores and dates read the same in every script. */
export const DATE_LOCALE: Record<Locale, string> = { en: "en-IN", hi: "hi-IN-u-nu-latn", te: "te-IN-u-nu-latn", ur: "ur-IN-u-nu-latn" };
