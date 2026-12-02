import { ExternalLink, MessageCircleReply, Wrench } from "lucide-react";
import type { Signal } from "@/lib/types";
import { CATEGORY_LABEL } from "@/lib/scoring/constants";
import { TrustBadge } from "@/components/trust-badge";
import { formatDate } from "@/lib/utils";

const CORRECTIVE_TEXT = {
  submitted: "Proof submitted, awaiting review",
  approved: "Corrective action reviewed",
  verified: "Fix confirmed by re-inspection",
  rejected: "Proof rejected",
} as const;

/** Chronological evidence. Every entry shows its trust tier, authority, sources, the owner's reply and any fix. */
export function SignalTimeline({ signals, labels }: { signals: Signal[]; labels: { ownerReply: string; correctiveAction: string; sources: string; revoked: string } }) {
  return (
    <ol className="relative space-y-0 border-l-2 border-border pl-6">
      {signals.map((s) => (
        <li key={s.id} className="relative pb-8 last:pb-0">
          <span
            aria-hidden
            className={`absolute -left-[33px] top-1 size-4 rounded-full border-2 border-background ${
              s.trust_tier === "verified" ? "bg-primary" : s.trust_tier === "corroborated" ? "bg-surface ring-2 ring-primary" : "bg-muted-foreground/40"
            }`}
          />
          <div className="flex flex-wrap items-center gap-2">
            <time dateTime={s.observed_on} className="text-sm font-semibold tabular">{formatDate(s.observed_on)}</time>
            <TrustBadge tier={s.trust_tier} />
            {s.status === "under_appeal" && <span className="rounded-sm bg-warn-soft px-2 py-0.5 text-xs font-semibold text-warn">Under appeal</span>}
            {s.is_demo && <span className="rounded-sm border border-dashed px-2 py-0.5 text-xs">Demo data</span>}
          </div>
          <h3 className="mt-1 font-semibold">
            {CATEGORY_LABEL[s.category]}
            {s.hygiene_score_pct != null && <span className="font-normal text-muted-foreground">: hygiene score {s.hygiene_score_pct}%</span>}
          </h3>
          <p className="max-w-prose text-sm">{s.summary}</p>
          {s.authority && <p className="mt-1 text-xs text-muted-foreground">Recorded by {s.authority}</p>}
          {s.sources.length > 0 && (
            <div className="mt-2">
              <p className="sr-only">{labels.sources}</p>
              <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                {s.sources.map((src) => (
                  <li key={src.id}>
                    <a href={src.url} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 text-primary underline underline-offset-2">
                      {src.publisher}
                      <ExternalLink className="size-3" aria-hidden />
                      <span className="sr-only">(opens in a new tab)</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {s.responses.map((r) => (
            <div key={r.id} className="mt-3 border-l-4 border-primary/40 bg-accent/50 px-3 py-2 text-sm">
              <p className="flex items-center gap-1 font-semibold"><MessageCircleReply className="size-4" aria-hidden />{labels.ownerReply}</p>
              <p>{r.body}</p>
            </div>
          ))}
          {s.corrective && s.corrective.status !== "rejected" && (
            <div className="mt-3 border-l-4 border-success bg-success-soft px-3 py-2 text-sm">
              <p className="flex items-center gap-1 font-semibold text-success">
                <Wrench className="size-4" aria-hidden />{labels.correctiveAction}: {s.corrective.kind === "revocation_order" && s.corrective.status === "verified" ? labels.revoked : CORRECTIVE_TEXT[s.corrective.status]}
              </p>
              <p>{s.corrective.description}</p>
              {s.corrective.source_url && (
                <a href={s.corrective.source_url} target="_blank" rel="noopener noreferrer nofollow" className="text-primary underline">Source</a>
              )}
            </div>
          )}
        </li>
      ))}
    </ol>
  );
}
