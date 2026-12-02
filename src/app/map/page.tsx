import type { Metadata } from "next";
import Link from "next/link";
import { repo } from "@/lib/data";
import { getDict } from "@/lib/i18n/server";
import { LazyMap } from "@/components/map/lazy-map";
import { OutbreakBanner } from "@/components/layout/banners";
import { SearchForm } from "@/components/search-form";
import { TrustBadge } from "@/components/trust-badge";
import { ScoreSeal } from "@/components/score-seal";
import { CATEGORY_LABEL } from "@/lib/scoring/constants";
import { formatDate } from "@/lib/utils";
import { RaidsStrip } from "@/components/raids-strip";
import { groupRaids, windowStart } from "@/lib/signals/raids";

export const metadata: Metadata = { title: "Map", description: "Every Hyderabad eatery on record, on one map, with its SafePlate score and the latest official actions." };

export default async function MapPage() {
  const t = await getDict();
  const [{ rows }, outbreaks, recent, week] = await Promise.all([
    repo.listRestaurants({ limit: 500 }), repo.listOutbreaks(), repo.recentSignals(40), repo.signalsSince(windowStart(7)),
  ]);
  const suspended = rows.filter((r) => r.active_suspension).length;
  // One register line per restaurant and date, listing every finding recorded that day.
  const grouped = new Map<string, (typeof recent)[number] & { categories: string[] }>();
  for (const s of recent) {
    const key = `${s.restaurant.slug}|${s.observed_on}`;
    const g = grouped.get(key);
    if (g) g.categories.push(CATEGORY_LABEL[s.category]);
    else grouped.set(key, { ...s, categories: [CATEGORY_LABEL[s.category]] });
  }
  const actions = [...grouped.values()].slice(0, 7);

  return (
    <>
      <OutbreakBanner t={t} outbreaks={outbreaks} />
      <section className="container grid gap-6 py-8 md:py-10 lg:grid-cols-[1fr_auto] lg:items-end">
        <div className="space-y-4">
          <h1 className="max-w-[18ch] text-3xl font-bold md:text-4xl">{t.tagline}</h1>
          <p className="max-w-prose text-lg text-muted-foreground">{t.heroLead}</p>
          <SearchForm placeholder={t.searchPlaceholder} label={t.search} />
        </div>
        <dl className="grid grid-cols-3 gap-6 border-t pt-4 text-sm lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
          <div><dt className="text-muted-foreground">Places on record</dt><dd className="tabular text-2xl font-bold">{rows.length}</dd></div>
          <div><dt className="text-muted-foreground">Licences suspended (180 days)</dt><dd className="tabular text-2xl font-bold text-danger">{suspended}</dd></div>
          <div><dt className="text-muted-foreground">Open illness clusters</dt><dd className="tabular text-2xl font-bold">{outbreaks.length}</dd></div>
        </dl>
      </section>

      <RaidsStrip raids={groupRaids(week)} labels={{ title: t.raidsThisWeek, lead: t.raidsThisWeekLead, none: t.raidsNone, suspended: t.licenceSuspended }} />

      <section aria-label={t.map} className="border-y bg-surface">
        <div className="grid lg:grid-cols-[minmax(0,1.7fr)_minmax(320px,1fr)]">
          <div className="h-[58vh] min-h-[360px] lg:h-[72vh]">
            <LazyMap restaurants={rows} />
          </div>
          <div className="border-t p-4 md:p-6 lg:max-h-[72vh] lg:overflow-y-auto lg:border-l lg:border-t-0">
            <h2 className="text-lg font-semibold">{t.recentActions}</h2>
            <ol className="mt-2">
              {actions.map((s) => (
                <li key={s.id} className="border-b py-3 last:border-b-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <TrustBadge tier={s.trust_tier} label={t[s.trust_tier]} />
                    <time className="text-xs text-muted-foreground" dateTime={s.observed_on}>{formatDate(s.observed_on)}</time>
                  </div>
                  <Link href={`/r/${s.restaurant.slug}`} className="mt-1 block font-semibold hover:text-primary hover:underline">
                    {s.restaurant.name}
                  </Link>
                  <p className="text-sm text-muted-foreground">{s.restaurant.area}: {s.categories.join(", ").toLowerCase()}</p>
                </li>
              ))}
            </ol>
            <Link href="/restaurants" className="mt-3 inline-block text-sm font-semibold text-primary underline">All restaurants</Link>
          </div>
        </div>
      </section>

      <section className="container grid gap-8 py-10 md:grid-cols-2">
        <div className="space-y-3">
          <h2 className="text-xl font-semibold">How to read a profile</h2>
          <p className="max-w-prose text-muted-foreground">
            Each signal carries the strength of its evidence. Only official records count in full; a single unverified claim counts for a fifth
            and fades after a few months.
          </p>
          <ul className="space-y-2">
            <li className="flex items-start gap-3"><TrustBadge tier="verified" label={t.verified} /><span className="text-sm">Inspection by FSSAI, TG SAFE / Commissioner of Food Safety or a municipal food safety team.</span></li>
            <li className="flex items-start gap-3"><TrustBadge tier="corroborated" label={t.corroborated} /><span className="text-sm">Two independent sources, or a citizen photo taken at the premises.</span></li>
            <li className="flex items-start gap-3"><TrustBadge tier="alleged" label={t.alleged} /><span className="text-sm">One unverified source. Shown so you can judge it, never treated as fact.</span></li>
          </ul>
        </div>
        <div className="flex flex-wrap items-center gap-6">
          <ScoreSeal score={92} band="good" labels={{ good: t.good }} />
          <ScoreSeal score={74} band="caution" labels={{ caution: t.caution }} />
          <ScoreSeal score={48} band="high_risk" labels={{ high_risk: t.highRisk }} />
          <p className="w-full text-sm text-muted-foreground">
            85 and above: good record. 65 to 84: caution. Below 65, or any live licence suspension: high risk.{" "}
            <Link href="/methodology" className="font-medium text-primary underline">{t.methodology}</Link>
          </p>
        </div>
      </section>
    </>
  );
}
