"use client";
import { COMMON } from "@/lib/i18n/ns/common";
import { isLocale } from "@/lib/i18n/dictionaries";

/** Last-resort boundary: it replaces the root layout, so it reads the language straight from the cookie. */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const v = typeof document === "undefined" ? undefined : document.cookie.match(/(?:^|;\s*)sp_locale=([a-z]{2})/)?.[1];
  const locale = isLocale(v) ? v : "en";
  const c = COMMON[locale];
  return (
    <html lang={locale} dir={locale === "ur" ? "rtl" : "ltr"}>
      <body style={{ fontFamily: "system-ui, sans-serif", padding: 32, color: "#14212B" }}>
        <h1>{c.errorTitle}</h1>
        <p>{c.errorBody}{error.digest ? ` ${c.reference} ${error.digest}` : ""}</p>
        <button onClick={reset} style={{ minHeight: 44, padding: "0 16px" }}>{c.tryAgain}</button>
      </body>
    </html>
  );
}
