import Link from "next/link";
import { Map as MapIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScoreSeal } from "@/components/score-seal";
import type { RaidGroup } from "@/lib/signals/raids";
import type { ViolationCategory } from "@/lib/types";
import type { RestaurantSummary } from "@/lib/data/models";
import type { LandingDict } from "@/lib/i18n/landing";
import { formatDate } from "@/lib/utils";
import { RestaurantJump, type JumpOption } from "./restaurant-jump";

type Labels = { good: string; caution: string; high_risk: string; no_data: string; suspended: string };

/** Headline, look-up box and the newest real register entry, stamped the way an inspection form would be. */
export function Hero({ l, options, latest, outlet, labels, cat, locale }: {
  l: LandingDict; options: JumpOption[]; latest: RaidGroup | null; outlet: RestaurantSummary | null; labels: Labels;
  cat: Record<ViolationCategory, string>; locale?: string;
}) {
  return (
    <section className="border-b bg-surface">
      <div className="container grid gap-10 py-12 md:py-16 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-center">
        <div className="space-y-6">
          <h1 className="max-w-[16ch] text-4xl font-bold md:text-[3.6rem] md:leading-[1.02]">{l.heroTitle}</h1>
          <p className="max-w-prose text-lg text-muted-foreground">{l.heroLead}</p>
          <RestaurantJump options={options} label={l.jumpLabel} placeholder={l.jumpPlaceholder} button={l.jumpButton} />
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg" variant="outline"><Link href="/map"><MapIcon aria-hidden />{l.openMap}</Link></Button>
            <Button asChild size="lg" variant="link"><Link href="/methodology">{l.howScores}</Link></Button>
          </div>
        </div>

        {latest && outlet && (
          <figure className="mx-auto w-full max-w-md rounded-lg border-2 border-primary/30 bg-background p-6 [background-image:repeating-linear-gradient(to_bottom,transparent_0,transparent_31px,hsl(var(--border))_31px,hsl(var(--border))_32px)]">
            <figcaption className="text-sm font-semibold text-muted-foreground">{l.latestEntry}</figcaption>
            <div className="mt-4 flex items-start gap-4">
              <ScoreSeal score={outlet.score} band={outlet.band} size="md" showLabel={false} labels={labels} />
              <div className="min-w-0 space-y-1">
                <p className="text-xl font-bold leading-tight">{latest.name}</p>
                <p className="text-sm text-muted-foreground">{latest.area}, <time dateTime={latest.observed_on}>{formatDate(latest.observed_on, locale)}</time></p>
                <p className="text-sm">{latest.categories.filter((c) => c !== "licence_suspended").map((c) => cat[c]).join(", ")}</p>
              </div>
            </div>
            {/* The stamp sits in the footer row, beside the link, so it can never cover the caption or the entry. */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
              <Link href={`/r/${latest.slug}`} className="font-semibold text-primary underline underline-offset-4">{l.seeProfile}</Link>
              {latest.suspended && (
                <p className="pointer-events-none -rotate-[6deg] rounded border-[3px] border-danger px-3 py-1 text-lg font-black uppercase tracking-wide text-danger opacity-90 mix-blend-multiply dark:mix-blend-normal">
                  {labels.suspended}
                </p>
              )}
            </div>
          </figure>
        )}
      </div>
    </section>
  );
}
