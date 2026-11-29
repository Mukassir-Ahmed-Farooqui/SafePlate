import { BANDS, CORRECTIVE_RECOVERY, DECAY_DAYS, SEVERITY, TRUST_WEIGHT } from "./constants";
import type { CorrectiveStatus, SignalStatus, TrustTier, ViolationCategory } from "../types";

export interface ScoringSignal {
  id: string;
  category: ViolationCategory;
  trust_tier: TrustTier;
  observed_on: string; // ISO date or datetime
  status: SignalStatus;
  corrective_status?: CorrectiveStatus | null;
}

export interface BreakdownRow {
  signal_id: string;
  category: ViolationCategory;
  trust_tier: TrustTier;
  severity: number;
  trust_weight: number;
  days_ago: number;
  decay: number;
  recovery: number;
  deduction: number;
}

export interface ScoreResult {
  score: number; // 0..100, one decimal
  band: "good" | "caution" | "high_risk" | "no_data";
  total_deduction: number;
  rows: BreakdownRow[];
  confidence: "high" | "medium" | "low";
  counted_signals: number;
}

const MS_PER_DAY = 86_400_000;

export function daysBetween(fromIso: string, asOf: Date): number {
  const from = new Date(fromIso.length === 10 ? `${fromIso}T00:00:00Z` : fromIso);
  const d = (asOf.getTime() - from.getTime()) / MS_PER_DAY;
  return Math.max(0, Math.floor(d));
}

export function decayFactor(days: number): number {
  return Math.exp(-Math.max(0, days) / DECAY_DAYS);
}

const round = (n: number, dp: number) => Math.round(n * 10 ** dp) / 10 ** dp;

/** Signals that count towards the score. Retracted ones never count. */
export function isCounted(s: Pick<ScoringSignal, "status">): boolean {
  return s.status === "active" || s.status === "under_appeal" || s.status === "resolved";
}

export function deductionFor(s: ScoringSignal, asOf: Date): BreakdownRow {
  const severity = SEVERITY[s.category];
  const trust_weight = TRUST_WEIGHT[s.trust_tier];
  const days_ago = daysBetween(s.observed_on, asOf);
  const decay = decayFactor(days_ago);
  const recovery = s.corrective_status ? CORRECTIVE_RECOVERY[s.corrective_status] : 0;
  const deduction = severity * trust_weight * decay * (1 - recovery);
  return {
    signal_id: s.id,
    category: s.category,
    trust_tier: s.trust_tier,
    severity,
    trust_weight,
    days_ago,
    decay: round(decay, 4),
    recovery,
    deduction: round(deduction, 3),
  };
}

/**
 * SafePlate Score = 100 − Σ severity × trust_weight × e^(−days/90) × (1 − recovery)
 * Mirrors SQL function public.safeplate_score().
 */
export function computeScore(signals: ScoringSignal[], asOf: Date = new Date()): ScoreResult {
  const counted = signals.filter(isCounted);
  const rows = counted.map((s) => deductionFor(s, asOf)).sort((a, b) => b.deduction - a.deduction);
  const total = rows.reduce((acc, r) => acc + r.deduction, 0);
  const score = round(Math.min(100, Math.max(0, 100 - total)), 1);

  const recent = counted.filter((s) => daysBetween(s.observed_on, asOf) <= 365);
  const confidence: ScoreResult["confidence"] = recent.some((s) => s.trust_tier === "verified")
    ? "high"
    : recent.some((s) => s.trust_tier === "corroborated")
      ? "medium"
      : "low";

  let band: ScoreResult["band"];
  if (counted.length === 0) band = "no_data";
  else if (score >= BANDS.good) band = "good";
  else if (score >= BANDS.caution) band = "caution";
  else band = "high_risk";

  return { score, band, total_deduction: round(total, 3), rows, confidence, counted_signals: counted.length };
}

export function bandColor(band: ScoreResult["band"]): string {
  switch (band) {
    case "good":
      return "#16a34a";
    case "caution":
      return "#d97706";
    case "high_risk":
      return "#dc2626";
    default:
      return "#6b7280";
  }
}
