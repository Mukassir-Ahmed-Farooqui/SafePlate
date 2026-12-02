import { TrustBadge } from "@/components/trust-badge";
import type { LandingDict } from "@/lib/i18n/landing";

/** The pipeline really is a sequence, so it is numbered; the trust tiers sit under step two. */
export function HowItWorks({ l, tiers }: { l: LandingDict; tiers: { verified: string; corroborated: string; alleged: string } }) {
  const steps = [
    { title: l.step1Title, body: l.step1Body },
    { title: l.step2Title, body: l.step2Body, tiers: true },
    { title: l.step3Title, body: l.step3Body },
  ];
  return (
    <section aria-labelledby="how-h" className="border-y bg-surface">
      <div className="container py-12">
        <h2 id="how-h" className="text-2xl font-bold">{l.howTitle}</h2>
        <p className="mt-1 text-muted-foreground">{l.howLead}</p>
        <ol className="mt-8 grid gap-8 md:grid-cols-3">
          {steps.map((s, i) => (
            <li key={s.title} className="relative border-t-4 border-primary pt-4">
              <span aria-hidden className="tabular text-sm font-bold text-primary">{i + 1}</span>
              <h3 className="mt-1 text-lg font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{s.body}</p>
              {s.tiers && (
                <ul className="mt-4 space-y-3">
                  <li className="flex items-start gap-3"><TrustBadge tier="verified" label={tiers.verified} /><span className="text-sm">{l.tierVerified}</span></li>
                  <li className="flex items-start gap-3"><TrustBadge tier="corroborated" label={tiers.corroborated} /><span className="text-sm">{l.tierCorroborated}</span></li>
                  <li className="flex items-start gap-3"><TrustBadge tier="alleged" label={tiers.alleged} /><span className="text-sm">{l.tierAlleged}</span></li>
                </ul>
              )}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
