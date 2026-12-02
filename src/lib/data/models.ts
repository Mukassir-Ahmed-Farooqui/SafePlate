import type { ScoreResult } from "@/lib/scoring/score";
import type { CitizenReportPublic, OutbreakCluster, Restaurant, Signal } from "@/lib/types";

export interface RestaurantSummary extends Restaurant {
  area_slug: string | null;
  score: number;
  band: ScoreResult["band"];
  signal_count: number;
  last_official_on: string | null;
  active_suspension: boolean;
  /** Most recent licence suspension on record and when it was cleared (re-inspection or verified fix), if ever. */
  last_suspended_on: string | null;
  cleared_on: string | null;
}

export interface RestaurantDetail extends RestaurantSummary {
  signals: Signal[];
  breakdown: ScoreResult;
  reports: CitizenReportPublic[];
  /** Aggregate "Is it open?" check-ins (public.checkin_summary); null when there were none in 48 h. */
  checkins: CheckinSummary | null;
  /** Set when 2+ people saw the outlet open during a live, uncleared suspension (public.open_while_suspended). */
  open_alert: OpenAlert | null;
}

/** Distinct people only; never who. */
export interface CheckinSummary {
  open_24h: number;
  closed_24h: number;
  closed_today: number;
}

export interface OpenAlert {
  restaurant_id: string;
  slug: string;
  name: string;
  area: string | null;
  is_demo: boolean;
  suspension_id: string;
  suspended_on: string;
  open_reporters_48h: number;
  last_open_at: string;
}

export interface QueueRow {
  restaurant_id: string;
  slug: string;
  name: string;
  area: string;
  score: number;
  last_inspection_on: string | null;
  open_signals_30d: number;
  sickness_7d: number;
  in_outbreak: boolean;
  active_suspension: boolean;
  open_while_suspended: boolean;
  risk: number;
}

export interface Area {
  id: string;
  slug: string;
  name: string;
  lat: number;
  lng: number;
}

export type { OutbreakCluster };

export interface ListFilters {
  q?: string;
  area?: string;
  min_score?: number;
  max_score?: number;
  caterer?: boolean;
  limit?: number;
  offset?: number;
}

/** A signal with the outlet it belongs to, for city-wide feeds (raids strip, digest, RSS). */
export type FeedSignal = Signal & { restaurant: { slug: string; name: string; area: string; area_slug: string | null } };

/** Landing-page headline numbers. Fictional [Demo] rows are never counted. */
export interface LandingStats {
  restaurants: number;
  signals: number;
  suspensions_this_month: number; // distinct outlets
  sources: number; // distinct sources cited by live signals
  latest_on: string | null;
}
