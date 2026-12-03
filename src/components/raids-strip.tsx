import Link from "next/link";
import type { RaidGroup } from "@/lib/signals/raids";
import type { ViolationCategory } from "@/lib/types";
import { SuspendedBadge } from "@/components/suspended-badge";
import { formatDate } from "@/lib/utils";

/** Horizontal strip of the last week's raids, one card per outlet and day, each linking to its profile. */
export function RaidsStrip({ raids, labels, cat, locale }: {
  raids: RaidGroup[]; labels: { title: string; lead: string; none: string }; cat: Record<ViolationCategory, string>; locale?: string;
}) {
  return (
    <section aria-labelledby="raids-h" className="container py-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="raids-h" className="text-lg font-semibold">
          {labels.title} <span className="tabular text-muted-foreground">({raids.length})</span>
        </h2>
        <p className="text-sm text-muted-foreground">{labels.lead}</p>
      </div>
      {raids.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">{labels.none}</p>
      ) : (
        <ol className="mt-3 flex snap-x gap-3 overflow-x-auto pb-2" tabIndex={0} aria-label={labels.title}>
          {raids.map((r) => (
            <li key={`${r.slug}-${r.observed_on}`} className="w-64 shrink-0 snap-start">
              <Link
                href={`/r/${r.slug}`}
                className={`flex h-full flex-col gap-1 rounded-lg border bg-surface p-3 hover:border-primary ${r.suspended ? "border-s-4 border-s-danger" : ""}`}
              >
                <time dateTime={r.observed_on} className="text-xs font-semibold tabular text-muted-foreground">{formatDate(r.observed_on, locale)}</time>
                <span className="font-semibold leading-snug">{r.name}</span>
                <span className="text-sm text-muted-foreground">{r.area}</span>
                <span className="text-xs">{r.categories.filter((c) => c !== "licence_suspended").map((c) => cat[c]).join(", ")}</span>
                {r.suspended && <SuspendedBadge on={r.observed_on} className="mt-auto self-start" />}
              </Link>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
