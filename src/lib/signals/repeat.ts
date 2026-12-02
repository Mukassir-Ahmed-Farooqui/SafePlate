import type { FeedSignal } from "@/lib/data/models";
import type { ViolationCategory } from "@/lib/types";

/** Findings that count as an enforcement action. Clean inspections and illness reports are not actions. */
export const ENFORCEMENT: readonly ViolationCategory[] = [
  "licence_suspended", "notice", "pests", "rotten", "expired", "dirty_storage", "no_licence", "records", "other",
];

export interface Offender {
  slug: string;
  name: string;
  area: string;
  actions: { date: string; categories: ViolationCategory[] }[]; // oldest first
  suspensions: number;
}

/**
 * Outlets with enforcement actions on at least `minDates` different dates. Only Verified or Corroborated
 * findings count, so a single unproven allegation can never make a place a "repeat offender".
 */
export function repeatOffenders(signals: FeedSignal[], minDates = 2): Offender[] {
  const by = new Map<string, Offender>();
  for (const s of signals) {
    if (s.status === "retracted" || s.trust_tier === "alleged" || !ENFORCEMENT.includes(s.category)) continue;
    const o = by.get(s.restaurant.slug) ?? { slug: s.restaurant.slug, name: s.restaurant.name, area: s.restaurant.area, actions: [], suspensions: 0 };
    const day = o.actions.find((a) => a.date === s.observed_on);
    if (day) { if (!day.categories.includes(s.category)) day.categories.push(s.category); }
    else o.actions.push({ date: s.observed_on, categories: [s.category] });
    by.set(s.restaurant.slug, o);
  }
  return [...by.values()]
    .filter((o) => o.actions.length >= minDates)
    .map((o) => {
      const actions = o.actions.sort((a, b) => a.date.localeCompare(b.date));
      return { ...o, actions, suspensions: actions.filter((a) => a.categories.includes("licence_suspended")).length };
    })
    .sort((a, b) => b.actions.length - a.actions.length || b.actions.at(-1)!.date.localeCompare(a.actions.at(-1)!.date) || a.name.localeCompare(b.name));
}
