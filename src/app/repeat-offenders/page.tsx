import type { Metadata } from "next";
import Link from "next/link";
import { Repeat } from "lucide-react";
import { repo } from "@/lib/data";
import { getDict, getLocale } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n/format";
import { repeatOffenders } from "@/lib/signals/repeat";
import { TrustBadge } from "@/components/trust-badge";
import { EmptyState } from "@/components/ui/states";
import { formatDate } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDict();
  return { title: t.repeatOffenders, description: t.repeatPage.metaDesc };
}

export default async function RepeatOffendersPage() {
  const [t, locale, all] = await Promise.all([getDict(), getLocale(), repo.signalsSince("2000-01-01", { limit: 2000 })]);
  const rows = repeatOffenders(all.filter((s) => !s.is_demo));
  const p = t.repeatPage;
  const tiers = { verified: t.verified, corroborated: t.corroborated, alleged: t.alleged };

  return (
    <div className="container py-8">
      <h1 className="text-3xl font-bold">{t.repeatOffenders}</h1>
      <p className="mt-2 max-w-prose text-muted-foreground">{t.repeatLead}</p>
      {rows.length === 0 ? (
        <div className="mt-8"><EmptyState icon={Repeat} title={t.repeatNone} /></div>
      ) : (
        <ul className="mt-8 divide-y border-y">
          {rows.map((o) => (
            <li key={o.slug} className="grid gap-3 py-5 md:grid-cols-[minmax(0,16rem)_1fr]">
              <div>
                <Link href={`/r/${o.slug}`} className="text-lg font-semibold hover:text-primary hover:underline">{o.name}</Link>
                <p className="text-sm text-muted-foreground">{o.area}</p>
                <p className="mt-1 text-sm">{fmt(p.actionDates, { n: o.actions.length })}{o.suspensions > 0 && <>, <span className="font-semibold text-danger">{o.suspensions > 1 ? fmt(p.suspensionsMany, { n: o.suspensions }) : p.suspensionsOne}</span></>}</p>
              </div>
              <ol className="relative flex gap-4 overflow-x-auto pb-1 before:absolute before:inset-x-0 before:top-[7px] before:h-0.5 before:bg-border" aria-label={fmt(p.timelineAria, { name: o.name })}>
                {o.actions.map((a) => {
                  const suspended = a.categories.includes("licence_suspended");
                  return (
                    <li key={a.date} className="relative w-44 shrink-0 pt-6">
                      <span aria-hidden className={`absolute start-0 top-0 size-4 rounded-full border-2 border-background ${suspended ? "bg-danger" : "bg-primary"}`} />
                      <time dateTime={a.date} className="block text-sm font-semibold tabular">{formatDate(a.date, locale)}</time>
                      <p className="text-sm">{a.categories.map((c) => t.common.cat[c]).join(", ")}</p>
                      <TrustBadge tier={a.tier} label={tiers[a.tier]} className="mt-1" />
                    </li>
                  );
                })}
              </ol>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
