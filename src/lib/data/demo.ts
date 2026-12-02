import seed from "../../../data/seed.json";
import { computeScore, daysBetween } from "@/lib/scoring/score";
import { monthStart } from "@/lib/signals/raids";
import { suspensionState } from "@/lib/signals/suspension";
import { rankForInspection } from "@/lib/scoring/risk";
import { detectOutbreaks } from "@/lib/geo/outbreak";
import type { CitizenReportPublic, Signal, Source, ViolationCategory } from "@/lib/types";
import type { Area, FeedSignal, LandingStats, ListFilters, OpenAlert, OutbreakCluster, QueueRow, RestaurantDetail, RestaurantSummary } from "./models";

/** Read-only repository over the bundled seed (used when Supabase is not configured). */
type SeedSignal = (typeof seed.signals)[number];

const sourcesById = new Map<string, Source>(seed.sources.map((s) => [s.id, s as Source]));

function toSignal(s: SeedSignal): Signal {
  return {
    id: s.id,
    restaurant_id: s.restaurant_id,
    category: s.category as ViolationCategory,
    trust_tier: s.trust_tier as Signal["trust_tier"],
    observed_on: s.observed_on,
    summary: s.summary,
    status: s.status as Signal["status"],
    authority: s.authority,
    hygiene_score_pct: s.hygiene_score_pct,
    sources: s.source_ids.map((id) => sourcesById.get(id)!).filter(Boolean),
    corrective: (s.corrective as Signal["corrective"]) ?? null,
    responses: s.responses as Signal["responses"],
    is_demo: s.is_demo,
  };
}

const signals = seed.signals.map(toSignal);

function reportsNow(now: Date): CitizenReportPublic[] {
  return seed.reports.map((r) => ({
    id: r.id,
    restaurant_id: r.restaurant_id,
    category: r.category as ViolationCategory,
    description: r.description,
    created_at: new Date(now.getTime() - r.hours_ago * 3_600_000).toISOString(),
    geo_check: r.geo_check as CitizenReportPublic["geo_check"],
    is_sickness: r.is_sickness,
    reporter_display: r.reporter_display,
    lat: r.lat,
    lng: r.lng,
    is_demo: true,
    status: r.status,
  })) as (CitizenReportPublic & { status: string })[];
}

function summarize(r: (typeof seed.restaurants)[number], now: Date): RestaurantSummary {
  const own = signals.filter((s) => s.restaurant_id === r.id);
  const result = computeScore(
    own.map((s) => ({ ...s, corrective_status: s.corrective?.status ?? null })),
    now,
  );
  const official = own.filter((s) => s.trust_tier === "verified").map((s) => s.observed_on).sort();
  const suspension = suspensionState(own, now);
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    area: r.area,
    area_slug: r.area_slug,
    address: r.address,
    lat: r.lat,
    lng: r.lng,
    location_precision: r.location_precision as "locality",
    fssai_licence: r.fssai_licence,
    cuisine: r.cuisine,
    is_caterer: r.is_caterer,
    is_demo: r.is_demo,
    claimed: r.claimed,
    score: result.score,
    // A live licence suspension always reads as high risk, whatever the arithmetic says.
    band: suspension.active ? "high_risk" : result.band,
    signal_count: own.length,
    last_official_on: official.at(-1) ?? null,
    active_suspension: suspension.active,
    last_suspended_on: suspension.last_suspended_on,
    cleared_on: suspension.cleared_on,
  };
}

export const demoRepo = {
  async listAreas(): Promise<Area[]> {
    return seed.areas;
  },

  async listRestaurants(f: ListFilters = {}): Promise<{ rows: RestaurantSummary[]; total: number }> {
    const now = new Date();
    const q = f.q?.toLowerCase();
    let rows = seed.restaurants.map((r) => summarize(r, now));
    if (q) rows = rows.filter((r) => r.name.toLowerCase().includes(q) || r.area.toLowerCase().includes(q));
    if (f.area) rows = rows.filter((r) => r.area_slug === f.area);
    if (f.min_score != null) rows = rows.filter((r) => r.score >= f.min_score!);
    if (f.max_score != null) rows = rows.filter((r) => r.score <= f.max_score!);
    if (f.caterer != null) rows = rows.filter((r) => r.is_caterer === f.caterer);
    rows.sort((a, b) => a.name.localeCompare(b.name));
    const offset = f.offset ?? 0;
    return { rows: rows.slice(offset, offset + (f.limit ?? 500)), total: rows.length };
  },

  async getRestaurant(slugOrId: string): Promise<RestaurantDetail | null> {
    const r = seed.restaurants.find((x) => x.slug === slugOrId || x.id === slugOrId);
    if (!r) return null;
    const now = new Date();
    const own = signals.filter((s) => s.restaurant_id === r.id && s.status !== "retracted");
    return {
      ...summarize(r, now),
      signals: [...own].sort((a, b) => b.observed_on.localeCompare(a.observed_on)),
      breakdown: computeScore(own.map((s) => ({ ...s, corrective_status: s.corrective?.status ?? null })), now),
      reports: reportsNow(now).filter((x) => x.restaurant_id === r.id && (x as { status?: string }).status === "approved"),
      // Check-ins only exist with a live backend: demo mode never invents them.
      checkins: null,
      open_alert: null,
    };
  },

  async listOutbreaks(): Promise<OutbreakCluster[]> {
    const now = new Date();
    const sick = reportsNow(now).filter((r) => r.is_sickness);
    return detectOutbreaks(sick, { now }).map((c, i) => ({ id: `demo-outbreak-${i}`, ...c }));
  },

  async recentSignals(limit = 8): Promise<(Signal & { restaurant: { slug: string; name: string; area: string } })[]> {
    const byId = new Map(seed.restaurants.map((r) => [r.id, r]));
    return [...signals]
      .filter((s) => s.category !== "inspection_pass")
      .sort((a, b) => b.observed_on.localeCompare(a.observed_on))
      .slice(0, limit)
      .map((s) => {
        const r = byId.get(s.restaurant_id)!;
        return { ...s, restaurant: { slug: r.slug, name: r.name, area: r.area } };
      });
  },

  async signalsSince(since: string, opts: { area?: string; limit?: number } = {}): Promise<FeedSignal[]> {
    const byId = new Map(seed.restaurants.map((r) => [r.id, r]));
    return signals
      .filter((s) => s.observed_on >= since && s.status !== "retracted")
      .map((s) => {
        const r = byId.get(s.restaurant_id)!;
        return { ...s, restaurant: { slug: r.slug, name: r.name, area: r.area, area_slug: r.area_slug } };
      })
      .filter((s) => !opts.area || s.restaurant.area_slug === opts.area)
      .sort((a, b) => b.observed_on.localeCompare(a.observed_on))
      .slice(0, opts.limit ?? 200);
  },

  async landingStats(now = new Date()): Promise<LandingStats> {
    const live = signals.filter((s) => !s.is_demo && s.status !== "retracted");
    const since = monthStart(now);
    return {
      restaurants: seed.restaurants.filter((r) => !r.is_demo).length,
      signals: live.length,
      suspensions_this_month: new Set(live.filter((s) => s.category === "licence_suspended" && s.observed_on >= since).map((s) => s.restaurant_id)).size,
      sources: new Set(live.flatMap((s) => s.sources.map((x) => x.id))).size,
      latest_on: live.map((s) => s.observed_on).sort().at(-1) ?? null,
    };
  },

  async listOpenWhileSuspended(): Promise<OpenAlert[]> {
    return [];
  },

  async inspectionQueue(limit = 50): Promise<QueueRow[]> {
    const now = new Date();
    const outbreaks = await this.listOutbreaks();
    const reports = reportsNow(now);
    const rows = seed.restaurants.map((r) => {
      const s = summarize(r, now);
      const own = signals.filter((x) => x.restaurant_id === r.id);
      return {
        restaurant_id: r.id,
        slug: r.slug,
        name: r.name,
        area: r.area,
        score: s.score,
        last_inspection_on: s.last_official_on,
        last_official_on: s.last_official_on,
        open_signals_30d: own.filter((x) => x.trust_tier !== "verified" && daysBetween(x.observed_on, now) <= 30).length,
        sickness_7d: reports.filter((x) => x.restaurant_id === r.id && x.is_sickness).length,
        in_outbreak: outbreaks.some((o) => o.restaurant_ids.includes(r.id)),
        active_suspension: s.active_suspension,
      };
    });
    return rankForInspection(
      rows.map((x) => ({
        ...x,
        recent_alleged_or_corroborated_30d: x.open_signals_30d,
        recent_sickness_reports_7d: x.sickness_7d,
        in_active_outbreak: x.in_outbreak,
        licence_suspended_recently: x.active_suspension,
        open_while_suspended: false,
      })),
      now,
    )
      .slice(0, limit)
      .map(({ restaurant_id, slug, name, area, score, last_inspection_on, open_signals_30d, sickness_7d, in_outbreak, active_suspension, open_while_suspended, risk }) => ({
        restaurant_id, slug, name, area, score, last_inspection_on, open_signals_30d, sickness_7d, in_outbreak, active_suspension, open_while_suspended, risk,
      }));
  },
};
