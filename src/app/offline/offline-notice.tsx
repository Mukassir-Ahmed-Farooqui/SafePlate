"use client";
import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";
import { EmptyState } from "@/components/ui/states";
import { COMMON } from "@/lib/i18n/ns/common";
import { isLocale, type Locale } from "@/lib/i18n/dictionaries";

function cookieLocale(): Locale {
  const v = document.cookie.match(/(?:^|;\s*)sp_locale=([a-z]{2})/)?.[1];
  return isLocale(v) ? v : "en";
}

export function OfflineNotice() {
  const [locale, setLocale] = useState<Locale>("en");
  // The page is static; the cookie is only readable after hydration.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setLocale(cookieLocale()), []);
  const c = COMMON[locale];
  return (
    <div className="container py-12">
      <EmptyState icon={WifiOff} title={c.offlineTitle}>{c.offlineBody}</EmptyState>
    </div>
  );
}
