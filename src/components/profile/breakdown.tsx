import type { ScoreResult } from "@/lib/scoring/score";
import type { Dict } from "@/lib/i18n/dictionaries";
import { fmt } from "@/lib/i18n/format";
import { TrustBadge } from "@/components/trust-badge";

/** The full arithmetic behind the score, one row per counted signal. */
export function ScoreBreakdown({ result, t }: { result: ScoreResult; t: Dict }) {
  const p = t.profile;
  const title = t.breakdown;
  const rows = result.rows.filter((r) => r.severity > 0);
  return (
    <section aria-labelledby="breakdown-h" className="space-y-3">
      <h2 id="breakdown-h" className="text-xl font-semibold">{title}</h2>
      <p className="max-w-prose text-sm text-muted-foreground">
        {p.formulaPre}<sup>{p.formulaSup}</sup> {p.formulaPost}
      </p>
      {rows.length === 0 ? (
        <p className="text-sm">{p.noDeductions}</p>
      ) : (
        <div className="overflow-x-auto rounded border bg-surface">
          <table className="w-full min-w-[600px] text-sm">
            <caption className="sr-only">{p.caption}</caption>
            <thead className="border-b bg-muted/60 text-start">
              <tr>
                <th scope="col" className="px-2 py-2 text-start font-semibold">{p.col.finding}</th>
                <th scope="col" className="px-2 py-2 text-start font-semibold">{p.col.evidence}</th>
                <th scope="col" className="px-2 py-2 text-end font-semibold">{p.col.severity}</th>
                <th scope="col" className="px-2 py-2 text-end font-semibold">{p.col.weight}</th>
                <th scope="col" className="px-2 py-2 text-end font-semibold">{p.col.age}</th>
                <th scope="col" className="px-2 py-2 text-end font-semibold">{p.col.decay}</th>
                <th scope="col" className="px-2 py-2 text-end font-semibold">{p.col.recovery}</th>
                <th scope="col" className="px-2 py-2 text-end font-semibold">{p.col.deduction}</th>
              </tr>
            </thead>
            <tbody className="tabular [&_td]:whitespace-nowrap [&_td:first-child]:whitespace-normal">
              {rows.map((r) => (
                <tr key={r.signal_id} className="border-b last:border-b-0">
                  <td className="px-2 py-2">{t.common.cat[r.category]}</td>
                  <td className="px-2 py-2"><TrustBadge tier={r.trust_tier} /></td>
                  <td className="px-2 py-2 text-end">{r.severity}</td>
                  <td className="px-2 py-2 text-end">× {r.trust_weight.toFixed(1)}</td>
                  <td className="px-2 py-2 text-end">{fmt(p.ageDays, { n: r.days_ago })}</td>
                  <td className="px-2 py-2 text-end">× {r.decay.toFixed(2)}</td>
                  <td className="px-2 py-2 text-end">{r.recovery ? `− ${Math.round(r.recovery * 100)}%` : "—"}</td>
                  <td className="px-2 py-2 text-end font-semibold">−{r.deduction.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t bg-muted/40 tabular">
              <tr>
                <th scope="row" colSpan={7} className="px-2 py-2 text-end font-semibold">{p.total}</th>
                <td className="px-2 py-2 text-end font-bold">−{result.total_deduction.toFixed(2)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </section>
  );
}
