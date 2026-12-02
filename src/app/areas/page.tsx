import type { Metadata } from "next";
import Link from "next/link";
import { repo } from "@/lib/data";
import { getDict } from "@/lib/i18n/server";
import { areaStats } from "@/lib/geo/areas";
import { LazyMap } from "@/components/map/lazy-map";
import { ScoreSeal } from "@/components/score-seal";
import { BANDS } from "@/lib/scoring/constants";

export const metadata: Metadata = {
  title: "Areas",
  description: "Food-hygiene records aggregated by Hyderabad locality: average SafePlate score, high-risk outlets and live licence suspensions.",
};

export default async function AreasPage() {
  const [t, { rows }] = await Promise.all([getDict(), repo.listRestaurants({ limit: 500 })]);
  const stats = areaStats(rows);
  const band = (s: number) => (s >= BANDS.good ? "good" : s >= BANDS.caution ? "caution" : "high_risk") as "good" | "caution" | "high_risk";

  return (
    <>
      <div className="container py-8">
        <h1 className="text-3xl font-bold">{t.areas}</h1>
        <p className="mt-2 max-w-prose text-muted-foreground">{t.areasLead}</p>
      </div>
      <section aria-label={t.map} className="h-[50vh] min-h-[340px] border-y">
        <LazyMap restaurants={rows} initialMode="heat" />
      </section>
      <div className="container py-8">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[36rem] text-sm">
            <caption className="sr-only">{t.areas}</caption>
            <thead className="border-b text-start text-muted-foreground">
              <tr>
                <th scope="col" className="py-2 text-start font-medium">Area</th>
                <th scope="col" className="py-2 text-start font-medium">Average score</th>
                <th scope="col" className="py-2 text-end font-medium">Places on record</th>
                <th scope="col" className="py-2 text-end font-medium">High risk</th>
                <th scope="col" className="py-2 text-end font-medium">{t.licenceSuspended}</th>
              </tr>
            </thead>
            <tbody>
              {stats.map((a) => (
                <tr key={a.slug} className="border-b last:border-b-0">
                  <th scope="row" className="py-2 text-start font-semibold">
                    <Link href={`/restaurants?area=${a.slug}`} className="hover:text-primary hover:underline">{a.name}</Link>
                  </th>
                  <td className="py-2"><ScoreSeal score={a.avg_score} band={band(a.avg_score)} size="sm" showLabel={false} /></td>
                  <td className="tabular py-2 text-end">{a.count}</td>
                  <td className={`tabular py-2 text-end ${a.high_risk ? "font-semibold text-danger" : ""}`}>{a.high_risk}</td>
                  <td className={`tabular py-2 text-end ${a.suspended ? "font-semibold text-danger" : ""}`}>{a.suspended}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
