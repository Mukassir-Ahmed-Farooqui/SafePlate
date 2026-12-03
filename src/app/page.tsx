import type { Metadata } from "next";
import { repo } from "@/lib/data";
import { getDict, getLocale } from "@/lib/i18n/server";
import { LANDING } from "@/lib/i18n/landing";
import { featuredRaid, groupRaids, windowStart } from "@/lib/signals/raids";
import { Hero } from "@/components/landing/hero";
import { Stats } from "@/components/landing/stats";
import { RaidsStrip } from "@/components/raids-strip";
import { HowItWorks } from "@/components/landing/how-it-works";
import { Features } from "@/components/landing/features";
import { Audiences } from "@/components/landing/audiences";
import { OpenData } from "@/components/landing/open-data";
import { Faq } from "@/components/landing/faq";

export async function generateMetadata(): Promise<Metadata> {
  const l = LANDING[await getLocale()];
  return { title: { absolute: `${l.metaTitle} · SafePlate Hyderabad` }, description: l.metaDescription };
}

/** Landing page. Every number and entry on it is read from the database at request time. */
export default async function LandingPage() {
  const [t, locale] = await Promise.all([getDict(), getLocale()]);
  const l = LANDING[locale];
  const [{ rows }, week, stats] = await Promise.all([repo.listRestaurants({ limit: 500 }), repo.signalsSince(windowStart(7)), repo.landingStats()]);
  const raids = groupRaids(week);
  const latest = featuredRaid(raids);
  const outlet = latest ? rows.find((r) => r.slug === latest.slug) ?? null : null;
  const options = rows.filter((r) => !r.is_demo).map((r) => ({ slug: r.slug, label: `${r.name}, ${r.area}` })).sort((a, b) => a.label.localeCompare(b.label));

  return (
    <>
      <Hero
        l={l} options={options} latest={latest} outlet={outlet}
        labels={{ good: t.good, caution: t.caution, high_risk: t.highRisk, no_data: t.noData, suspended: t.licenceSuspended }}
        cat={t.common.cat} locale={locale}
      />
      <Stats l={l} s={stats} />
      <RaidsStrip raids={raids} labels={{ title: t.raidsThisWeek, lead: t.raidsThisWeekLead, none: t.raidsNone }} cat={t.common.cat} locale={locale} />
      <HowItWorks l={l} tiers={{ verified: t.verified, corroborated: t.corroborated, alleged: t.alleged }} />
      <Features l={l} />
      <Audiences l={l} />
      <OpenData l={l} />
      <Faq l={l} />
    </>
  );
}
