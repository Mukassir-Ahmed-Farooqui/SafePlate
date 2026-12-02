import { daysBetween } from "./score";

export interface RiskInput {
  restaurant_id: string;
  score: number;
  last_inspection_on: string | null;
  recent_alleged_or_corroborated_30d: number;
  recent_sickness_reports_7d: number;
  in_active_outbreak: boolean;
  licence_suspended_recently: boolean;
  /** 2+ people checked it in as open during a live, uncleared suspension (public.open_while_suspended). */
  open_while_suspended?: boolean;
}

/**
 * "Inspect next" priority. Higher = inspect sooner. Mirrors view public.inspection_queue.
 *  - hygiene deficit (100 - score)                    up to 100
 *  - unresolved citizen/news signals in last 30 days   8 each, cap 40
 *  - sickness reports in last 7 days                   15 each, cap 45
 *  - inside an active outbreak cluster                 +50
 *  - time since last inspection                        1 pt / 12 days, cap 30 (never inspected = 30)
 *  - recently suspended (verify compliance before reopening) +20
 *  - possibly operating while suspended (migration 0012)    +40
 */
export function riskScore(r: RiskInput, asOf: Date = new Date()): number {
  const deficit = 100 - r.score;
  const signals = Math.min(40, r.recent_alleged_or_corroborated_30d * 8);
  const sickness = Math.min(45, r.recent_sickness_reports_7d * 15);
  const outbreak = r.in_active_outbreak ? 50 : 0;
  const staleness = r.last_inspection_on ? Math.min(30, daysBetween(r.last_inspection_on, asOf) / 12) : 30;
  const suspended = r.licence_suspended_recently ? 20 : 0;
  const openWhileSuspended = r.open_while_suspended ? 40 : 0;
  return Math.round((deficit + signals + sickness + outbreak + staleness + suspended + openWhileSuspended) * 10) / 10;
}

export function rankForInspection<T extends RiskInput>(rows: T[], asOf: Date = new Date()): (T & { risk: number })[] {
  return rows.map((r) => ({ ...r, risk: riskScore(r, asOf) })).sort((a, b) => b.risk - a.risk);
}
