import type { FeedSignal } from "@/lib/data/models";
import type { TrustTier, ViolationCategory } from "@/lib/types";

/** Findings that count as an enforcement action. Clean inspections and illness reports are not actions. */
export const ENFORCEMENT: readonly ViolationCategory[] = [
  "licence_suspended", "notice", "pests", "rotten", "expired", "dirty_storage", "no_licence", "records", "other",
];

export interface Offender {
  slug: string;
  name: string;
  area: string;
  actions: { date: string; categories: ViolationCategory[]; tier: TrustTier }[]; // oldest first; tier = strongest that day
  suspensions: number;
}

const RANK: Record<TrustTier, number> = { verified: 2, corroborated: 1, alleged: 0 };

/**
 * Outlets with enforcement actions on at least `minDates` different dates. At least one of those dates must
 * carry a Verified or Corroborated finding, so allegations alone can never make a place a "repeat offender";
 * each date keeps its strongest trust tier so the page can label it.
 */
export function repeatOffenders(signals: FeedSignal[], minDates = 2): Offender[] {
  const by = new Map<string, Offender>();
  for (const s of signals) {
    if (s.status === "retracted" || !ENFORCEMENT.includes(s.category)) continue;
    const o = by.get(s.restaurant.slug) ?? { slug: s.restaurant.slug, name: s.restaurant.name, area: s.restaurant.area, actions: [], suspensions: 0 };
    const day = o.actions.find((a) => a.date === s.observed_on);
    if (!day) o.actions.push({ date: s.observed_on, categories: [s.category], tier: s.trust_tier });
    else {
      if (!day.categories.includes(s.category)) day.categories.push(s.category);
      if (RANK[s.trust_tier] > RANK[day.tier]) day.tier = s.trust_tier;
    }
    by.set(s.restaurant.slug, o);
  }
  return [...by.values()]
    .filter((o) => o.actions.length >= minDates && o.actions.some((a) => a.tier !== "alleged"))
    .map((o) => {
      const actions = o.actions.sort((a, b) => a.date.localeCompare(b.date));
      return { ...o, actions, suspensions: actions.filter((a) => a.categories.includes("licence_suspended")).length };
    })
    .sort((a, b) => b.actions.length - a.actions.length || b.actions.at(-1)!.date.localeCompare(a.actions.at(-1)!.date) || a.name.localeCompare(b.name));
}
