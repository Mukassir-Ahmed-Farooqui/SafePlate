import "server-only";
import { cookies } from "next/headers";
import { DICTIONARIES, isLocale, type Locale } from "./dictionaries";

export const LOCALE_COOKIE = "sp_locale";

export async function getLocale(): Promise<Locale> {
  const v = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isLocale(v) ? v : "en";
}

export async function getDict() {
  return DICTIONARIES[await getLocale()];
}
