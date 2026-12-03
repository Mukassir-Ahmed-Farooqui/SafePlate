import type { Metadata } from "next";
import Link from "next/link";
import { SearchX } from "lucide-react";
import { repo } from "@/lib/data";
import { getDict, getLocale } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n/format";
import { RestaurantRow } from "@/components/restaurant-row";
import { EmptyState } from "@/components/ui/states";
import { Button } from "@/components/ui/button";
import { listQuerySchema } from "@/lib/validation";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDict()).restaurants };
}

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function RestaurantsPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const parsed = listQuerySchema.safeParse({ q: one(sp.q) || undefined, area: one(sp.area) || undefined, limit: 100 });
  const f = parsed.success ? { q: parsed.data.q, area: parsed.data.area } : {};
  const band = one(sp.band);
  const outbreakOnly = one(sp.outbreak) === "1";
  const [t, locale, areas, { rows }, outbreaks] = await Promise.all([getDict(), getLocale(), repo.listAreas(), repo.listRestaurants({ ...f, limit: 500 }), repo.listOutbreaks()]);
  const p = t.listPage;
  const outbreakIds = new Set(outbreaks.flatMap((o) => o.restaurant_ids));
  const shown = rows
    .filter((r) => !band || r.band === band)
    .filter((r) => !outbreakOnly || outbreakIds.has(r.id))
    .sort((a, b) => a.score - b.score);

  return (
    <div className="container py-8">
      <h1 className="text-3xl font-bold">{t.restaurants}</h1>
      <form className="mt-6 grid gap-3 rounded border bg-surface p-4 sm:grid-cols-[2fr_1fr_1fr_auto]" role="search">
        <div className="grid gap-1">
          <label htmlFor="q" className="text-sm font-medium">{p.nameOrArea}</label>
          <input id="q" name="q" defaultValue={f.q ?? ""} maxLength={80} className="min-h-11 rounded border border-input bg-surface px-3" />
        </div>
        <div className="grid gap-1">
          <label htmlFor="area" className="text-sm font-medium">{p.locality}</label>
          <select id="area" name="area" defaultValue={f.area ?? ""} className="min-h-11 rounded border border-input bg-surface px-3">
            <option value="">{p.allLocalities}</option>
            {areas.map((a) => <option key={a.slug} value={a.slug}>{a.name}</option>)}
          </select>
        </div>
        <div className="grid gap-1">
          <label htmlFor="band" className="text-sm font-medium">{p.record}</label>
          <select id="band" name="band" defaultValue={band ?? ""} className="min-h-11 rounded border border-input bg-surface px-3">
            <option value="">{p.any}</option>
            <option value="high_risk">{t.highRisk}</option>
            <option value="caution">{t.caution}</option>
            <option value="good">{t.good}</option>
            <option value="no_data">{t.noData}</option>
          </select>
        </div>
        <Button type="submit" className="self-end">{p.apply}</Button>
      </form>
      <p className="mt-4 text-sm text-muted-foreground" aria-live="polite">
        {fmt(outbreakOnly ? p.countCluster : p.count, { shown: shown.length, total: rows.length })}
      </p>
      {shown.length ? (
        <ul className="mt-2">{shown.map((r) => <RestaurantRow key={r.id} r={r} lastOfficial={p.lastOfficial} locale={locale} />)}</ul>
      ) : (
        <EmptyState icon={SearchX} title={p.emptyTitle} className="mt-6" action={<Button asChild variant="outline"><Link href="/restaurants">{p.clearFilters}</Link></Button>}>
          {p.emptyBody}
        </EmptyState>
      )}
    </div>
  );
}
