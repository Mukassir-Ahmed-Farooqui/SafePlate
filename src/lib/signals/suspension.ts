import { daysBetween } from "@/lib/scoring/score";
import type { Signal } from "@/lib/types";
import { formatDate, istDaysSince } from "@/lib/utils";
import { fmt } from "@/lib/i18n/format";

export interface SuspensionState {
  active: boolean;
  last_suspended_on: string | null;
  cleared_on: string | null;
  /** Latest "reported reopened" signal after the latest suspension; it never clears anything. */
  reopen_reported_on: string | null;
}

const TIER_RANK = { verified: 3, corroborated: 2, alleged: 1 } as const;

/**
 * TypeScript mirror of public.restaurant_clearance / restaurant_scores (migrations 0011 and 0014), used by demo mode.
 * A suspension is cleared by the first later inspection_pass, a verified corrective action on it, or a 'cleared'
 * signal (authority lifted it) on or after its date whose trust tier is at least the suspension's own.
 */
export function suspensionState(
  signals: Pick<Signal, "id" | "category" | "status" | "observed_on" | "corrective" | "trust_tier">[],
  now = new Date(),
): SuspensionState {
  const live = signals.filter((s) => s.status !== "retracted");
  const clearance = live
    .filter((s) => s.category === "licence_suspended")
    .map((s) => {
      const pass = live.filter((p) => p.category === "inspection_pass" && p.observed_on > s.observed_on).map((p) => p.observed_on).sort()[0];
      const fix = s.corrective?.status === "verified" ? s.corrective.created_at.slice(0, 10) : undefined;
      const lift = live
        .filter((l) => l.category === "cleared" && l.observed_on >= s.observed_on && TIER_RANK[l.trust_tier] >= TIER_RANK[s.trust_tier])
        .map((l) => l.observed_on).sort()[0];
      const cleared = [pass, fix, lift].filter((d): d is string => !!d).sort()[0] ?? null;
      const reopened = live.filter((o) => o.category === "reopened" && o.observed_on >= s.observed_on).map((o) => o.observed_on).sort().at(-1) ?? null;
      return { status: s.status, suspended_on: s.observed_on, cleared_on: cleared, reopen_reported_on: reopened };
    })
    .sort((a, b) => b.suspended_on.localeCompare(a.suspended_on));
  return {
    active: clearance.some((c) => c.status === "active" && !c.cleared_on && daysBetween(c.suspended_on, now) < 180),
    last_suspended_on: clearance[0]?.suspended_on ?? null,
    cleared_on: clearance[0]?.cleared_on ?? null,
    reopen_reported_on: clearance[0]?.reopen_reported_on ?? null,
  };
}

/** For this many days a suspension badge states it as fact; after that the order may have been lifted unrecorded. */
export const SUSPENSION_CONFIRMED_DAYS = 14;

export interface SuspensionBadge {
  /** "suspended": within 14 days of the order. "unconfirmed": older, with no clearance or later record either way. */
  kind: "suspended" | "unconfirmed";
  on: string;
}

/**
 * What a badge may honestly claim about a live suspension. Counted in India-time calendar days: on the day of the
 * order and the 13 days after it the badge reads "Licence suspended <date>"; from day 14 it reads
 * "Suspended <date> · current status unconfirmed", because a suspension is usually lifted once the outlet complies
 * and that lifting is rarely published.
 */
export function suspensionBadge(active: boolean, suspendedOn: string | null, now = new Date()): SuspensionBadge | null {
  if (!active || !suspendedOn) return null;
  return { kind: istDaysSince(suspendedOn, now) >= SUSPENSION_CONFIRMED_DAYS ? "unconfirmed" : "suspended", on: suspendedOn };
}

/** The badge text in a UI language, from the `suspendedOn` / `suspendedUnconfirmed` templates. */
export function suspensionBadgeText(b: SuspensionBadge, templates: { suspendedOn: string; suspendedUnconfirmed: string }, locale = "en"): string {
  return fmt(b.kind === "suspended" ? templates.suspendedOn : templates.suspendedUnconfirmed, { date: formatDate(b.on, locale) });
}
