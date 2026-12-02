import type { Metadata } from "next";
import Link from "next/link";
import { SearchX } from "lucide-react";
import { repo } from "@/lib/data";
import { getDict } from "@/lib/i18n/server";
import { RestaurantRow } from "@/components/restaurant-row";
import { EmptyState } from "@/components/ui/states";
import { Button } from "@/components/ui/button";
import { listQuerySchema } from "@/lib/validation";

export const metadata: Metadata = { title: "Restaurants" };

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function RestaurantsPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const parsed = listQuerySchema.safeParse({ q: one(sp.q) || undefined, area: one(sp.area) || undefined, limit: 100 });
  const f = parsed.success ? { q: parsed.data.q, area: parsed.data.area } : {};
  const band = one(sp.band);
  const outbreakOnly = one(sp.outbreak) === "1";
  const [t, areas, { rows }, outbreaks] = await Promise.all([getDict(), repo.listAreas(), repo.listRestaurants({ ...f, limit: 500 }), repo.listOutbreaks()]);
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
          <label htmlFor="q" className="text-sm font-medium">Name or area</label>
          <input id="q" name="q" defaultValue={f.q ?? ""} maxLength={80} className="min-h-11 rounded border border-input bg-surface px-3" />
        </div>
        <div className="grid gap-1">
          <label htmlFor="area" className="text-sm font-medium">Locality</label>
          <select id="area" name="area" defaultValue={f.area ?? ""} className="min-h-11 rounded border border-input bg-surface px-3">
            <option value="">All localities</option>
            {areas.map((a) => <option key={a.slug} value={a.slug}>{a.name}</option>)}
          </select>
        </div>
        <div className="grid gap-1">
          <label htmlFor="band" className="text-sm font-medium">Record</label>
          <select id="band" name="band" defaultValue={band ?? ""} className="min-h-11 rounded border border-input bg-surface px-3">
            <option value="">Any</option>
            <option value="high_risk">{t.highRisk}</option>
            <option value="caution">{t.caution}</option>
            <option value="good">{t.good}</option>
            <option value="no_data">{t.noData}</option>
          </select>
        </div>
        <Button type="submit" className="self-end">Apply</Button>
      </form>
      <p className="mt-4 text-sm text-muted-foreground" aria-live="polite">
        {shown.length} of {rows.length} places, lowest score first{outbreakOnly ? ", linked to an open illness cluster" : ""}.
      </p>
      {shown.length ? (
        <ul className="mt-2">{shown.map((r) => <RestaurantRow key={r.id} r={r} suspendedLabel={t.licenceSuspended} />)}</ul>
      ) : (
        <EmptyState icon={SearchX} title="No places match these filters" className="mt-6" action={<Button asChild variant="outline"><Link href="/restaurants">Clear filters</Link></Button>}>
          Try a nearby locality or remove the record filter. If a place is missing, report it and we will add it.
        </EmptyState>
      )}
    </div>
  );
}
