import type { CheckinSummary } from "@/lib/data/models";
import type { CheckinDict } from "@/lib/i18n/ns/checkin";
import { fmt } from "@/lib/i18n/format";

/** Mirrors public.record_checkin(): how close the device must be to the pin. */
export function checkinRadius(precision: "exact" | "locality"): number {
  return precision === "locality" ? 500 : 150;
}

/** The public lines for a profile, e.g. "Seen open by 3 people in the last 24 h", "Reported closed today". */
export function checkinLines(s: CheckinSummary | null, t: Pick<CheckinDict, "seenOpenOne" | "seenOpenMany" | "closedTodayOne" | "closedTodayMany">): string[] {
  if (!s) return [];
  const lines: string[] = [];
  if (s.open_24h > 0) lines.push(s.open_24h === 1 ? t.seenOpenOne : fmt(t.seenOpenMany, { n: s.open_24h }));
  if (s.closed_today > 0) lines.push(s.closed_today === 1 ? t.closedTodayOne : fmt(t.closedTodayMany, { n: s.closed_today }));
  return lines;
}
