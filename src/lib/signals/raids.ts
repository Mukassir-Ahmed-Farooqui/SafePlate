import type { FeedSignal } from "@/lib/data/models";
import type { ViolationCategory } from "@/lib/types";

/** First calendar day (YYYY-MM-DD, India time) of the window of `days` days ending today. */
export function windowStart(days: number, now = new Date()): string {
  const today = new Date(now.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }) + "T00:00:00Z");
  today.setUTCDate(today.getUTCDate() - (days - 1));
  return today.toISOString().slice(0, 10);
}

/** First day (YYYY-MM-DD) of the current calendar month in India time. */
export function monthStart(now = new Date()): string {
  return now.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }).slice(0, 8) + "01";
}

export interface RaidGroup {
  slug: string;
  name: string;
  area: string;
  observed_on: string;
  categories: ViolationCategory[];
  suspended: boolean;
}

/**
 * One entry per outlet and date: a raid usually yields several findings on the same day.
 * Clean inspections are not raids and are left out. Newest first; on the same day, suspensions lead.
 */
export function groupRaids(signals: FeedSignal[]): RaidGroup[] {
  const groups = new Map<string, RaidGroup>();
  for (const s of signals) {
    if (s.category === "inspection_pass" || s.status === "retracted") continue;
    const key = `${s.restaurant.slug}|${s.observed_on}`;
    const g = groups.get(key) ?? { slug: s.restaurant.slug, name: s.restaurant.name, area: s.restaurant.area, observed_on: s.observed_on, categories: [], suspended: false };
    if (!g.categories.includes(s.category)) g.categories.push(s.category);
    g.suspended ||= s.category === "licence_suspended";
    groups.set(key, g);
  }
  return [...groups.values()].sort(
    (a, b) => b.observed_on.localeCompare(a.observed_on) || Number(b.suspended) - Number(a.suspended) || a.name.localeCompare(b.name),
  );
}
