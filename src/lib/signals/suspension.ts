import { daysBetween } from "@/lib/scoring/score";
import type { Signal } from "@/lib/types";

export interface SuspensionState {
  active: boolean;
  last_suspended_on: string | null;
  cleared_on: string | null;
}

/**
 * TypeScript mirror of public.restaurant_clearance / restaurant_scores (migration 0011), used by demo mode.
 * A suspension is cleared by the first later inspection_pass or by a verified corrective action on it.
 */
export function suspensionState(
  signals: Pick<Signal, "id" | "category" | "status" | "observed_on" | "corrective">[],
  now = new Date(),
): SuspensionState {
  const live = signals.filter((s) => s.status !== "retracted");
  const clearance = live
    .filter((s) => s.category === "licence_suspended")
    .map((s) => {
      const pass = live.filter((p) => p.category === "inspection_pass" && p.observed_on > s.observed_on).map((p) => p.observed_on).sort()[0];
      const fix = s.corrective?.status === "verified" ? s.corrective.created_at.slice(0, 10) : undefined;
      const cleared = [pass, fix].filter((d): d is string => !!d).sort()[0] ?? null;
      return { status: s.status, suspended_on: s.observed_on, cleared_on: cleared };
    })
    .sort((a, b) => b.suspended_on.localeCompare(a.suspended_on));
  return {
    active: clearance.some((c) => c.status === "active" && !c.cleared_on && daysBetween(c.suspended_on, now) < 180),
    last_suspended_on: clearance[0]?.suspended_on ?? null,
    cleared_on: clearance[0]?.cleared_on ?? null,
  };
}
