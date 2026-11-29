import { haversineMeters } from "./distance";

export const OUTBREAK_RADIUS_M = 2000;
export const OUTBREAK_WINDOW_H = 48;
export const OUTBREAK_MIN_REPORTS = 3;

export interface SicknessReport {
  id: string;
  restaurant_id: string;
  lat: number;
  lng: number;
  created_at: string;
}

export interface Cluster {
  report_ids: string[];
  restaurant_ids: string[];
  centroid: { lat: number; lng: number };
  window_start: string;
  window_end: string;
  count: number;
}

/**
 * Flags ≥3 sickness reports within 2 km of each other inside a rolling 48 h window.
 * Greedy seed-expansion: each report seeds a candidate cluster of all reports within
 * radius & window of it; maximal non-overlapping clusters are returned (largest first).
 * Mirrors SQL function public.detect_outbreaks().
 */
export function detectOutbreaks(
  reports: SicknessReport[],
  opts: { radiusM?: number; windowH?: number; minReports?: number; now?: Date } = {},
): Cluster[] {
  const radiusM = opts.radiusM ?? OUTBREAK_RADIUS_M;
  const windowMs = (opts.windowH ?? OUTBREAK_WINDOW_H) * 3_600_000;
  const minReports = opts.minReports ?? OUTBREAK_MIN_REPORTS;
  const now = opts.now ?? new Date();

  const recent = reports.filter((r) => now.getTime() - new Date(r.created_at).getTime() <= windowMs);
  const candidates = recent.map((seed) => {
    const members = recent.filter(
      (r) =>
        haversineMeters(seed, r) <= radiusM &&
        Math.abs(new Date(r.created_at).getTime() - new Date(seed.created_at).getTime()) <= windowMs,
    );
    return members;
  });
  candidates.sort((a, b) => b.length - a.length);

  const used = new Set<string>();
  const clusters: Cluster[] = [];
  for (const members of candidates) {
    const fresh = members.filter((m) => !used.has(m.id));
    if (fresh.length < minReports) continue;
    fresh.forEach((m) => used.add(m.id));
    const times = fresh.map((m) => new Date(m.created_at).getTime());
    clusters.push({
      report_ids: fresh.map((m) => m.id),
      restaurant_ids: Array.from(new Set(fresh.map((m) => m.restaurant_id))),
      centroid: {
        lat: fresh.reduce((a, m) => a + m.lat, 0) / fresh.length,
        lng: fresh.reduce((a, m) => a + m.lng, 0) / fresh.length,
      },
      window_start: new Date(Math.min(...times)).toISOString(),
      window_end: new Date(Math.max(...times)).toISOString(),
      count: fresh.length,
    });
  }
  return clusters;
}
