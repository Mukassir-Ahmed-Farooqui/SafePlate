import type { RestaurantSummary } from "@/lib/data/models";
import { COMMON } from "@/lib/i18n/ns/common";
import { DICTIONARIES, type Locale } from "@/lib/i18n/dictionaries";
import { fmt } from "@/lib/i18n/format";
import { suspensionBadge, suspensionBadgeText } from "@/lib/signals/suspension";
import { formatDate } from "@/lib/utils";

type ShareInput = Pick<RestaurantSummary, "name" | "area" | "score" | "band" | "active_suspension" | "last_suspended_on" | "cleared_on">;

/**
 * One-line status used by the share card and the share message, e.g. "Licence suspended 1 Dec 2026 · Score 84".
 * Follows the same 14-day rule as the badge, so a share never claims more than the profile does.
 */
export function shareStatus(r: ShareInput, locale: Locale = "en", now = new Date()): string {
  const c = COMMON[locale];
  const score = r.band === "no_data" ? DICTIONARIES[locale].noData : fmt(c.shareScore, { n: Math.round(r.score) });
  const badge = suspensionBadge(r.active_suspension, r.last_suspended_on, now);
  if (badge) return `${suspensionBadgeText(badge, c, locale)} · ${score}`;
  if (r.cleared_on) return `${fmt(c.shareCleared, { date: formatDate(r.cleared_on, locale) })} · ${score}`;
  return score;
}

/** WhatsApp click-to-share link (no API key, opens the app or web.whatsapp.com). */
export function whatsappShareUrl(r: ShareInput, profileUrl: string, locale: Locale = "en", now = new Date()): string {
  const text = fmt(COMMON[locale].shareMessage, { name: r.name, area: r.area, status: shareStatus(r, locale, now), url: profileUrl });
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
