import type { Locale } from "../dictionaries";
import { COMMON } from "./common";
import { ERRORS } from "./errors";

const pick = (l: Locale) => ({
  common: COMMON[l],
  errors: ERRORS[l],
});
export type Namespaces = ReturnType<typeof pick>;
export const NS: Record<Locale, Namespaces> = { en: pick("en"), hi: pick("hi"), te: pick("te"), ur: pick("ur") };
