import type { TrustTier, ViolationCategory, CorrectiveStatus } from "../types";

/**
 * SINGLE SOURCE OF TRUTH (TypeScript side). These values are mirrored in
 * supabase/migrations/0002_scoring.sql and a unit test asserts they match.
 */
export const SEVERITY: Record<ViolationCategory, number> = {
  pests: 10, // pest / rodent / insect infestation
  rotten: 10, // rotten, spoiled or fungus-contaminated food
  expired: 7, // expired food articles
  dirty_storage: 5, // unhygienic storage / kitchen, veg-non-veg mixing
  no_licence: 4, // operating without (or with expired) FSSAI licence
  licence_suspended: 15, // regulator suspended FSSAI licence (strongest administrative action)
  notice: 3, // improvement / show-cause notice where findings were not itemised
  records: 2, // missing water analysis, pest control, medical records
  sickness: 8, // reported illness after eating
  other: 3,
  inspection_pass: 0, // a clean/high-score inspection: no deduction, raises confidence
  cleared: 0, // the authority lifted/revoked a suspension or restored the licence (0014 clears the suspension)
  reopened: 0, // reported open again with no stated authority action; never clears a suspension
};

export const TRUST_WEIGHT: Record<TrustTier, number> = {
  verified: 1.0,
  corroborated: 0.6,
  alleged: 0.2,
};

/** Fraction of a signal's deduction recovered once corrective action is proven. */
export const CORRECTIVE_RECOVERY: Record<CorrectiveStatus, number> = {
  submitted: 0, // owner uploaded proof, not yet reviewed
  approved: 0.3, // moderator reviewed photo/document proof
  verified: 0.6, // inspector re-inspection confirmed the fix
  rejected: 0,
};

export const DECAY_DAYS = 90; // e^(-days/90)

export const BANDS = { good: 85, caution: 65 } as const;

export const CATEGORY_LABEL: Record<ViolationCategory, string> = {
  pests: "Pest / rodent infestation",
  rotten: "Rotten or spoiled food",
  expired: "Expired food articles",
  dirty_storage: "Unhygienic storage / kitchen",
  no_licence: "No valid FSSAI licence",
  licence_suspended: "FSSAI licence suspended",
  notice: "Improvement / show-cause notice",
  records: "Missing mandatory records",
  sickness: "Illness reported after eating",
  other: "Other concern",
  inspection_pass: "Inspection result (no deduction)",
  cleared: "Suspension lifted by the authority",
  reopened: "Reported reopened (not confirmed by the authority)",
};
