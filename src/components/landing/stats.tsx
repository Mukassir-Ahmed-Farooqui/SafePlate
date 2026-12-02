import type { LandingStats } from "@/lib/data/models";
import type { LandingDict } from "@/lib/i18n/landing";
import { formatDate } from "@/lib/utils";

/** Four live counts from landing_stats(). Numbers only; no rounding up, no "+" padding. */
export function Stats({ l, s }: { l: LandingDict; s: LandingStats }) {
  const items = [
    { label: l.statRestaurants, value: s.restaurants },
    { label: l.statSignals, value: s.signals },
    { label: l.statSuspensions, value: s.suspensions_this_month, danger: s.suspensions_this_month > 0 },
    { label: l.statSources, value: s.sources },
  ];
  return (
    <section aria-labelledby="stats-h" className="container py-10">
      <h2 id="stats-h" className="sr-only">{l.statsTitle}</h2>
      <dl className="grid grid-cols-2 border-y md:grid-cols-4">
        {items.map((i, n) => (
          <div key={i.label} className={`flex flex-col-reverse gap-1 py-5 ps-4 ${n > 0 ? "md:border-s" : ""} ${n % 2 ? "border-s md:border-s" : ""} ${n > 1 ? "border-t md:border-t-0" : ""}`}>
            <dt className="text-sm text-muted-foreground">{i.label}</dt>
            <dd className={`tabular text-3xl font-bold md:text-4xl ${i.danger ? "text-danger" : ""}`}>{i.value.toLocaleString("en-IN")}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-sm text-muted-foreground">
        {l.statsNote} {s.latest_on ? <time dateTime={s.latest_on}>{formatDate(s.latest_on)}</time> : "—"}
      </p>
    </section>
  );
}
