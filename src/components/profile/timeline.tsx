import { ExternalLink, MessageCircleReply, Wrench } from "lucide-react";
import type { Signal } from "@/lib/types";
import type { Dict } from "@/lib/i18n/dictionaries";
import { fmt } from "@/lib/i18n/format";
import { TrustBadge } from "@/components/trust-badge";
import { formatDate } from "@/lib/utils";

/** Chronological evidence. Every entry shows its trust tier, authority, sources, the owner's reply and any fix. */
export function SignalTimeline({ signals, t, locale }: { signals: Signal[]; t: Dict; locale: string }) {
  const p = t.profile;
  const labels = { ownerReply: t.ownerReply, correctiveAction: t.correctiveAction, sources: t.sources, revoked: t.reopen.timelineRevoked };
  return (
    <ol className="relative space-y-0 border-s-2 border-border ps-6">
      {signals.map((s) => (
        <li key={s.id} className="relative pb-8 last:pb-0">
          <span
            aria-hidden
            className={`absolute -start-[33px] top-1 size-4 rounded-full border-2 border-background ${
              s.trust_tier === "verified" ? "bg-primary" : s.trust_tier === "corroborated" ? "bg-surface ring-2 ring-primary" : "bg-muted-foreground/40"
            }`}
          />
          <div className="flex flex-wrap items-center gap-2">
            <time dateTime={s.observed_on} className="text-sm font-semibold tabular">{formatDate(s.observed_on, locale)}</time>
            <TrustBadge tier={s.trust_tier} />
            {s.status === "under_appeal" && <span className="rounded-sm bg-warn-soft px-2 py-0.5 text-xs font-semibold text-warn">{t.common.underAppeal}</span>}
            {s.is_demo && <span className="rounded-sm border border-dashed px-2 py-0.5 text-xs">{t.common.demoData}</span>}
          </div>
          <h3 className="mt-1 font-semibold">
            {t.common.cat[s.category]}
            {s.hygiene_score_pct != null && <span className="font-normal text-muted-foreground">: {fmt(p.hygieneScore, { n: s.hygiene_score_pct })}</span>}
          </h3>
          <p className="max-w-prose text-sm">{s.summary}</p>
          {s.authority && <p className="mt-1 text-xs text-muted-foreground">{fmt(p.recordedBy, { by: s.authority })}</p>}
          {s.sources.length > 0 && (
            <div className="mt-2">
              <p className="sr-only">{labels.sources}</p>
              <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                {s.sources.map((src) => (
                  <li key={src.id}>
                    <a href={src.url} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 text-primary underline underline-offset-2">
                      {src.publisher}
                      <ExternalLink className="size-3" aria-hidden />
                      <span className="sr-only">{t.common.opensNewTab}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {s.responses.map((r) => (
            <div key={r.id} className="mt-3 border-s-4 border-primary/40 bg-accent/50 px-3 py-2 text-sm">
              <p className="flex items-center gap-1 font-semibold"><MessageCircleReply className="size-4" aria-hidden />{labels.ownerReply}</p>
              <p>{r.body}</p>
            </div>
          ))}
          {s.corrective && s.corrective.status !== "rejected" && (
            <div className="mt-3 border-s-4 border-success bg-success-soft px-3 py-2 text-sm">
              <p className="flex items-center gap-1 font-semibold text-success">
                <Wrench className="size-4" aria-hidden />{labels.correctiveAction}: {s.corrective.kind === "revocation_order" && s.corrective.status === "verified" ? labels.revoked : p.corrective[s.corrective.status]}
              </p>
              <p>{s.corrective.description}</p>
              {s.corrective.source_url && (
                <a href={s.corrective.source_url} target="_blank" rel="noopener noreferrer nofollow" className="text-primary underline">{p.source}</a>
              )}
            </div>
          )}
        </li>
      ))}
    </ol>
  );
}
