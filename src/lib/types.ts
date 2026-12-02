export type TrustTier = "verified" | "corroborated" | "alleged";

export type ViolationCategory =
  | "pests"
  | "rotten"
  | "expired"
  | "dirty_storage"
  | "no_licence"
  | "licence_suspended"
  | "notice"
  | "records"
  | "sickness"
  | "other"
  | "inspection_pass"
  | "cleared"
  | "reopened";

export type SignalStatus = "active" | "under_appeal" | "resolved" | "retracted";
export type CorrectiveStatus = "submitted" | "approved" | "verified" | "rejected";
export type SourceKind = "official" | "news" | "social" | "review" | "citizen" | "business";
export type AppRole = "citizen" | "owner" | "inspector" | "moderator" | "admin";

export interface Source {
  id: string;
  kind: SourceKind;
  publisher: string;
  url: string;
  title: string;
  published_at: string | null;
}

export interface CorrectiveAction {
  id: string;
  signal_id: string;
  description: string;
  status: CorrectiveStatus;
  proof_url: string | null;
  source_url?: string | null;
  /** "revocation_order": the authority's order lifting a suspension (migration 0015). */
  kind?: "fix" | "revocation_order";
  created_at: string;
}

export interface BusinessResponse {
  id: string;
  signal_id: string;
  body: string;
  created_at: string;
}

export interface Signal {
  id: string;
  restaurant_id: string;
  category: ViolationCategory;
  trust_tier: TrustTier;
  observed_on: string; // ISO date
  summary: string;
  status: SignalStatus;
  authority: string | null; // e.g. "TG SAFE", "CMC", "CFS Telangana"
  hygiene_score_pct: number | null;
  sources: Source[];
  corrective: CorrectiveAction | null;
  responses: BusinessResponse[];
  is_demo: boolean;
}

export interface Restaurant {
  id: string;
  slug: string;
  name: string;
  area: string;
  address: string | null;
  lat: number;
  lng: number;
  location_precision: "exact" | "locality";
  fssai_licence: string | null;
  cuisine: string | null;
  is_caterer: boolean;
  is_demo: boolean;
  claimed: boolean;
}

export interface CitizenReportPublic {
  id: string;
  restaurant_id: string;
  category: ViolationCategory;
  description: string;
  created_at: string;
  geo_check: "pass" | "fail" | "no_exif";
  is_sickness: boolean;
  reporter_display: string; // "Anonymous" or chosen name
  lat: number;
  lng: number;
  is_demo: boolean;
}

export interface OutbreakCluster {
  id: string;
  centroid: { lat: number; lng: number };
  report_ids: string[];
  restaurant_ids: string[];
  window_start: string;
  window_end: string;
  count: number;
}
