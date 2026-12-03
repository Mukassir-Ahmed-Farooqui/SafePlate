import type { Locale } from "../dictionaries";
import { COMMON } from "./common";
import { ERRORS } from "./errors";
import { CHECKIN } from "./checkin";
import { REOPEN } from "./reopen";
import { STAFF } from "./staff";
import { AUTH } from "./auth";
import { OWNER } from "./owner";
import { PAGES } from "./pages";
import { PROFILE } from "./profile";
import { LEGAL } from "./legal";

const pick = (l: Locale) => ({
  common: COMMON[l],
  errors: ERRORS[l],
  checkin: CHECKIN[l],
  reopen: REOPEN[l],
  ...STAFF[l],
  ...AUTH[l],
  ...OWNER[l],
  ...PAGES[l],
  ...PROFILE[l],
  ...LEGAL[l],
});
export type Namespaces = ReturnType<typeof pick>;
export const NS: Record<Locale, Namespaces> = { en: pick("en"), hi: pick("hi"), te: pick("te"), ur: pick("ur") };
