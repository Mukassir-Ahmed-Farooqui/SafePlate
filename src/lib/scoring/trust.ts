import type { SourceKind, TrustTier } from "../types";

export interface TrustInput {
  sources: { kind: SourceKind; publisher: string }[];
  /** citizen report passed EXIF geo-check (photo taken within ~200 m of the restaurant) */
  geoVerifiedReport?: boolean;
}

/**
 * Verified     — at least one official source (FSSAI / TG SAFE / CFS Telangana / municipal food safety wing / inspector log)
 * Corroborated — 2+ independent publishers, OR a citizen photo report that passed the EXIF geo-check
 * Alleged      — anything else (single unverified source)
 * Mirrors SQL function public.derive_trust_tier().
 */
export function deriveTrustTier({ sources, geoVerifiedReport }: TrustInput): TrustTier {
  if (sources.some((s) => s.kind === "official")) return "verified";
  const publishers = new Set(sources.map((s) => s.publisher.trim().toLowerCase()).filter(Boolean));
  if (publishers.size >= 2 || geoVerifiedReport) return "corroborated";
  return "alleged";
}

export const TRUST_LABEL: Record<TrustTier, { label: string; description: string }> = {
  verified: {
    label: "Verified",
    description: "From an official inspection record (FSSAI, TG SAFE / Commissioner of Food Safety, municipal food safety team).",
  },
  corroborated: {
    label: "Corroborated",
    description: "Reported by 2+ independent sources, or a citizen photo whose GPS metadata places it at the premises.",
  },
  alleged: {
    label: "Alleged",
    description: "Single unverified source. Shown for transparency, carries low weight, and is not a finding of fact.",
  },
};
