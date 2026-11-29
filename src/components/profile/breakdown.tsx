import type { ScoreResult } from "@/lib/scoring/score";
import { CATEGORY_LABEL } from "@/lib/scoring/constants";
import { TrustBadge } from "@/components/trust-badge";

/** The full arithmetic behind the score, one row per counted signal. */
export function ScoreBreakdown({ result, title }: { result: ScoreResult; title: string }) {
  const rows = result.rows.filter((r) => r.severity > 0);
  return (
    <section aria-labelledby="breakdown-h" className="space-y-3">
      <h2 id="breakdown-h" className="text-xl font-semibold">{title}</h2>
      <p className="max-w-prose text-sm text-muted-foreground">
        Score = 100 − Σ severity × trust weight × e<sup>−days/90</sup> × (1 − corrective recovery). Older and weaker evidence counts for less.
      </p>
      {rows.length === 0 ? (
        <p className="text-sm">No deductions: nothing on record lowers this score.</p>
      ) : (
        <div className="overflow-x-auto rounded border bg-surface">
          <table className="w-full min-w-[600px] text-sm">
            <caption className="sr-only">Score deductions per signal</caption>
            <thead className="border-b bg-muted/60 text-left">
              <tr>
                <th scope="col" className="px-2 py-2 font-semibold">Finding</th>
                <th scope="col" className="px-2 py-2 font-semibold">Evidence</th>
                <th scope="col" className="px-2 py-2 text-right font-semibold">Severity</th>
                <th scope="col" className="px-2 py-2 text-right font-semibold">Weight</th>
                <th scope="col" className="px-2 py-2 text-right font-semibold">Age</th>
                <th scope="col" className="px-2 py-2 text-right font-semibold">Decay</th>
                <th scope="col" className="px-2 py-2 text-right font-semibold">Recovery</th>
                <th scope="col" className="px-2 py-2 text-right font-semibold">Deduction</th>
              </tr>
            </thead>
            <tbody className="tabular [&_td]:whitespace-nowrap [&_td:first-child]:whitespace-normal">
              {rows.map((r) => (
                <tr key={r.signal_id} className="border-b last:border-b-0">
                  <td className="px-2 py-2">{CATEGORY_LABEL[r.category]}</td>
                  <td className="px-2 py-2"><TrustBadge tier={r.trust_tier} /></td>
                  <td className="px-2 py-2 text-right">{r.severity}</td>
                  <td className="px-2 py-2 text-right">× {r.trust_weight.toFixed(1)}</td>
                  <td className="px-2 py-2 text-right">{r.days_ago} d</td>
                  <td className="px-2 py-2 text-right">× {r.decay.toFixed(2)}</td>
                  <td className="px-2 py-2 text-right">{r.recovery ? `− ${Math.round(r.recovery * 100)}%` : "—"}</td>
                  <td className="px-2 py-2 text-right font-semibold">−{r.deduction.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t bg-muted/40 tabular">
              <tr>
                <th scope="row" colSpan={7} className="px-2 py-2 text-right font-semibold">Total deduction</th>
                <td className="px-2 py-2 text-right font-bold">−{result.total_deduction.toFixed(2)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </section>
  );
}
