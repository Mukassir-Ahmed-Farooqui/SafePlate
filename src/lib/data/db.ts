import "server-only";
import { createPublicClient, createUserClient } from "@/lib/supabase/server";
import { BANDS } from "@/lib/scoring/constants";
import type { BreakdownRow, ScoreResult } from "@/lib/scoring/score";
import type { CitizenReportPublic, CorrectiveStatus, Signal, Source } from "@/lib/types";
import type { Area, CheckinSummary, FeedSignal, LandingStats, ListFilters, OpenAlert, OutbreakCluster, QueueRow, RestaurantDetail, RestaurantSummary } from "./models";
import { orSafe } from "./search";

/** Supabase-backed repository. Public reads use the anon client, so RLS decides what is visible. */

function band(score: number, count: number): ScoreResult["band"] {
  if (count === 0) return "no_data";
  return score >= BANDS.good ? "good" : score >= BANDS.caution ? "caution" : "high_risk";
}

type ScoreRow = {
  id: string; slug: string; name: string; area: string | null; area_slug: string | null; cuisine: string | null;
  is_caterer: boolean; is_demo: boolean; location_precision: "exact" | "locality"; claimed: boolean;
  lat: number; lng: number; score: number; signal_count: number; last_official_on: string | null; active_suspension: boolean;
  last_suspended_on: string | null; cleared_on: string | null;
};

function toSummary(r: ScoreRow): RestaurantSummary {
  return {
    ...r, area: r.area ?? "Hyderabad", address: null, fssai_licence: null,
    score: Number(r.score), signal_count: Number(r.signal_count), band: r.active_suspension ? "high_risk" : band(Number(r.score), Number(r.signal_count)),
  };
}

export const dbRepo = {
  async listAreas(): Promise<Area[]> {
    const { data, error } = await createPublicClient().from("areas").select("id, slug, name").order("name");
    if (error) throw error;
    return (data ?? []).map((a) => ({ ...a, lat: 0, lng: 0 }));
  },

  async listRestaurants(f: ListFilters = {}): Promise<{ rows: RestaurantSummary[]; total: number }> {
    let q = createPublicClient().from("restaurant_scores").select("*", { count: "exact" });
    if (f.q) {
      const term = orSafe(f.q);
      if (term) q = q.or(`name.ilike.%${term}%,area.ilike.%${term}%`);
    }
    if (f.area) q = q.eq("area_slug", f.area);
    if (f.min_score != null) q = q.gte("score", f.min_score);
    if (f.max_score != null) q = q.lte("score", f.max_score);
    if (f.caterer != null) q = q.eq("is_caterer", f.caterer);
    const offset = f.offset ?? 0;
    const { data, error, count } = await q.order("name").range(offset, offset + (f.limit ?? 500) - 1);
    if (error) throw error;
    return { rows: (data as ScoreRow[]).map(toSummary), total: count ?? 0 };
  },

  async getRestaurant(slugOrId: string): Promise<RestaurantDetail | null> {
    const sb = createPublicClient();
    const isId = /^[0-9a-f-]{36}$/.test(slugOrId);
    const { data: row, error } = await sb.from("restaurant_scores").select("*").eq(isId ? "id" : "slug", slugOrId).maybeSingle();
    if (error) throw error;
    if (!row) return null;
    const summary = toSummary(row as ScoreRow);

    const [sig, bd, rep, chk, alert] = await Promise.all([
      sb.from("signals")
        .select("id, restaurant_id, category, trust_tier, observed_on, summary, status, authority, hygiene_score_pct, is_demo, " +
          "signal_sources(sources(id, kind, publisher, url, title, published_at)), " +
          "corrective_actions(id, signal_id, description, status, public_proof_path, source_url, kind, created_at), " +
          "business_responses(id, signal_id, body, created_at, status)")
        .eq("restaurant_id", summary.id)
        .order("observed_on", { ascending: false }),
      sb.rpc("score_breakdown", { p_restaurant: summary.id }),
      sb.from("public_reports").select("*").eq("restaurant_id", summary.id).order("created_at", { ascending: false }).limit(20),
      sb.from("checkin_summary").select("open_24h, closed_24h, closed_today").eq("restaurant_id", summary.id).maybeSingle(),
      sb.from("open_while_suspended").select("*").eq("restaurant_id", summary.id).order("suspended_on", { ascending: false }).limit(1).maybeSingle(),
    ]);
    if (chk.error) throw chk.error;
    if (alert.error) throw alert.error;
    if (sig.error) throw sig.error;
    if (bd.error) throw bd.error;
    if (rep.error) throw rep.error;

    type Raw = Omit<Signal, "sources" | "corrective" | "responses"> & {
      signal_sources: { sources: Source }[];
      corrective_actions: { id: string; signal_id: string; description: string; status: CorrectiveStatus; public_proof_path: string | null; source_url: string | null; kind: "fix" | "revocation_order"; created_at: string }[];
      business_responses: { id: string; signal_id: string; body: string; created_at: string; status: string }[];
    };
    const signals: Signal[] = (sig.data as unknown as Raw[]).map((s) => {
      // A verified authority order outranks ordinary fix proof; otherwise the first on record.
      const c = s.corrective_actions.find((x) => x.kind === "revocation_order" && x.status === "verified") ?? s.corrective_actions[0];
      return {
        id: s.id, restaurant_id: s.restaurant_id, category: s.category, trust_tier: s.trust_tier, observed_on: s.observed_on,
        summary: s.summary, status: s.status, authority: s.authority, hygiene_score_pct: s.hygiene_score_pct, is_demo: s.is_demo,
        sources: s.signal_sources.map((x) => x.sources),
        corrective: c ? { id: c.id, signal_id: c.signal_id, description: c.description, status: c.status, proof_url: c.public_proof_path, source_url: c.source_url, kind: c.kind, created_at: c.created_at } : null,
        responses: s.business_responses.filter((r) => r.status === "published"),
      };
    });

    const rows = (bd.data as BreakdownRow[]).map((r) => ({ ...r, severity: +r.severity, trust_weight: +r.trust_weight, decay: +r.decay, recovery: +r.recovery, deduction: +r.deduction }));
    const total = rows.reduce((a, r) => a + r.deduction, 0);
    const recent = signals.filter((s) => s.status !== "retracted" && Date.now() - Date.parse(s.observed_on) <= 365 * 86_400_000);
    const breakdown: ScoreResult = {
      score: summary.score, band: summary.band, total_deduction: Math.round(total * 1000) / 1000, rows,
      counted_signals: rows.length,
      confidence: recent.some((s) => s.trust_tier === "verified") ? "high" : recent.some((s) => s.trust_tier === "corroborated") ? "medium" : "low",
    };
    return {
      ...summary, signals, breakdown, reports: (rep.data ?? []) as CitizenReportPublic[],
      checkins: (chk.data as CheckinSummary | null) ?? null, open_alert: (alert.data as OpenAlert | null) ?? null,
    };
  },

  async listOutbreaks(): Promise<OutbreakCluster[]> {
    const { data, error } = await createPublicClient()
      .from("outbreak_alerts").select("id, report_ids, restaurant_ids, window_start, window_end, report_count")
      .eq("status", "open").order("created_at", { ascending: false });
    if (error) throw error;
    // Centroid isn't needed by the UI beyond the restaurants involved; map uses restaurant pins.
    return (data ?? []).map((a) => ({ ...a, count: a.report_count, centroid: { lat: 0, lng: 0 } }));
  },

  async recentSignals(limit = 8) {
    const { data, error } = await createPublicClient()
      .from("signals")
      .select("id, restaurant_id, category, trust_tier, observed_on, summary, status, authority, hygiene_score_pct, is_demo, restaurants(slug, name, areas(name))")
      .neq("category", "inspection_pass").order("observed_on", { ascending: false }).limit(limit);
    if (error) throw error;
    type Row = Signal & { restaurants: { slug: string; name: string; areas: { name: string } | null } };
    return (data as unknown as Row[]).map((s) => ({
      ...s, sources: [], corrective: null, responses: [],
      restaurant: { slug: s.restaurants.slug, name: s.restaurants.name, area: s.restaurants.areas?.name ?? "" },
    }));
  },

  /** Non-retracted signals observed on or after `since` (YYYY-MM-DD), newest first, optionally for one area. */
  async signalsSince(since: string, opts: { area?: string; limit?: number } = {}): Promise<FeedSignal[]> {
    let q = createPublicClient()
      .from("signals")
      .select("id, restaurant_id, category, trust_tier, observed_on, summary, status, authority, hygiene_score_pct, is_demo, " +
        "signal_sources(sources(id, kind, publisher, url, title, published_at)), restaurants!inner(slug, name, areas!inner(name, slug))")
      .gte("observed_on", since).neq("status", "retracted");
    if (opts.area) q = q.eq("restaurants.areas.slug", opts.area);
    const { data, error } = await q.order("observed_on", { ascending: false }).limit(opts.limit ?? 200);
    if (error) throw error;
    type Row = Omit<Signal, "sources"> & { signal_sources: { sources: Source }[]; restaurants: { slug: string; name: string; areas: { name: string; slug: string } } };
    return (data as unknown as Row[]).map(({ signal_sources, restaurants, ...s }) => ({
      ...s, sources: signal_sources.map((x) => x.sources), corrective: null, responses: [],
      restaurant: { slug: restaurants.slug, name: restaurants.name, area: restaurants.areas.name, area_slug: restaurants.areas.slug },
    }));
  },

  async landingStats(): Promise<LandingStats> {
    const { data, error } = await createPublicClient().rpc("landing_stats");
    if (error) throw error;
    return data as LandingStats;
  },

  /** Outlets flagged as possibly operating while suspended, most people first. */
  async listOpenWhileSuspended(): Promise<OpenAlert[]> {
    const { data, error } = await createPublicClient().from("open_while_suspended").select("*")
      .order("open_reporters_48h", { ascending: false }).order("last_open_at", { ascending: false });
    if (error) throw error;
    return (data ?? []) as OpenAlert[];
  },

  /** Staff-only: the RPC itself checks the caller's role, so this must use the user-scoped client. */
  async inspectionQueue(limit = 50): Promise<QueueRow[]> {
    const sb = await createUserClient();
    const { data, error } = await sb.rpc("inspection_queue", { p_limit: limit });
    if (error) throw error;
    return (data ?? []).map((r: QueueRow) => ({ ...r, score: +r.score, risk: +r.risk }));
  },
};
