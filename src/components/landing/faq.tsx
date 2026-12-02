import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { LandingDict } from "@/lib/i18n/landing";

/** FAQ with native <details>: keyboard and screen-reader friendly with no JavaScript. Then the closing call to action. */
export function Faq({ l }: { l: LandingDict }) {
  return (
    <>
      <section aria-labelledby="faq-h" className="border-t bg-surface">
        <div className="container max-w-3xl py-12">
          <h2 id="faq-h" className="text-2xl font-bold">{l.faqTitle}</h2>
          <div className="mt-6 divide-y border-y">
            {l.faq.map(({ q, a }) => (
              <details key={q} className="group py-4">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 font-semibold [&::-webkit-details-marker]:hidden">
                  {q}
                  <ChevronDown className="size-5 shrink-0 transition-transform group-open:rotate-180" aria-hidden />
                </summary>
                <p className="mt-2 max-w-prose text-muted-foreground">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
      <section aria-labelledby="closing-h" className="border-t">
        <div className="container flex flex-wrap items-center justify-between gap-4 py-10">
          <h2 id="closing-h" className="text-xl font-bold">{l.closingTitle}</h2>
          <Button asChild size="lg"><Link href="/restaurants">{l.closingCta}</Link></Button>
        </div>
      </section>
    </>
  );
}
