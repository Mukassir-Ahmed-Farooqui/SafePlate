import Link from "next/link";
import { Button } from "@/components/ui/button";
import type { LandingDict } from "@/lib/i18n/landing";

/** Credibility: the formula as published in the methodology, plus links to the method and the API. */
export function OpenData({ l }: { l: LandingDict }) {
  return (
    <section aria-labelledby="open-h" className="container grid gap-8 py-12 lg:grid-cols-2 lg:items-center">
      <div className="space-y-4">
        <h2 id="open-h" className="text-2xl font-bold">{l.openTitle}</h2>
        <p className="max-w-prose text-muted-foreground">{l.openBody}</p>
        <div className="flex flex-wrap gap-3">
          <Button asChild><Link href="/methodology">{l.openMethod}</Link></Button>
          <Button asChild variant="outline"><Link href="/api-docs">{l.openApi}</Link></Button>
        </div>
      </div>
      <pre dir="ltr" className="overflow-x-auto rounded-lg border bg-surface p-5 text-sm leading-relaxed"><code>{`score = 100 − Σ severity × trust_weight
              × e^(−days / 90) × (1 − recovery)

trust_weight  verified 1.0 · corroborated 0.6 · alleged 0.2
bands         good ≥ 85 · caution 65–84 · high risk < 65

GET /api/v1/restaurants?area=charminar   (CC BY 4.0)`}</code></pre>
    </section>
  );
}
