import type { MetadataRoute } from "next";
import { repo } from "@/lib/data";
import { publicEnv } from "@/lib/env";

export const revalidate = 3600;

/** Public pages plus every restaurant profile. Account, portal and API paths are left out (see robots.ts). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = publicEnv.NEXT_PUBLIC_SITE_URL;
  const pages = ["/", "/map", "/restaurants", "/caterers", "/repeat-offenders", "/areas", "/methodology", "/api-docs", "/privacy", "/terms", "/takedown"];
  const { rows } = await repo.listRestaurants({ limit: 500 }).catch(() => ({ rows: [] }));
  return [
    ...pages.map((p) => ({ url: `${base}${p === "/" ? "" : p}`, changeFrequency: "daily" as const, priority: p === "/" ? 1 : 0.6 })),
    ...rows.filter((r) => !r.is_demo).map((r) => ({ url: `${base}/r/${r.slug}`, changeFrequency: "weekly" as const, priority: 0.5 })),
  ];
}
