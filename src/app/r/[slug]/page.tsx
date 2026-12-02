import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Ban, BadgeCheck, FileWarning, MapPin, Printer, Share2, Store, TriangleAlert } from "lucide-react";
import { repo } from "@/lib/data";
import { getDict, getLocale } from "@/lib/i18n/server";
import { ScoreSeal } from "@/components/score-seal";
import { ScoreBreakdown } from "@/components/profile/breakdown";
import { SignalTimeline } from "@/components/profile/timeline";
import { FollowButton } from "@/components/profile/follow-button";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/states";
import { SuspendedBadge } from "@/components/suspended-badge";
import { suspensionBadge } from "@/lib/signals/suspension";
import { formatDate } from "@/lib/utils";
import { CATEGORY_LABEL } from "@/lib/scoring/constants";
import { attribution } from "@/lib/signals/attribution";
import { whatsappShareUrl } from "@/lib/share";
import { isDemoMode, publicEnv } from "@/lib/env";
import { getSessionUser } from "@/lib/supabase/server";
import { CheckinPanel } from "@/components/profile/checkin-panel";
import { fmt } from "@/lib/i18n/format";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const r = await repo.getRestaurant(slug);
  if (!r) return { title: "Not found" };
  return { title: `${r.name}, ${r.area}`, openGraph: { title: `${r.name}, ${r.area} · SafePlate Hyderabad`, type: "website" }, description: `SafePlate hygiene score ${Math.round(r.score)}/100 with ${r.signal_count} recorded signals and sources.` };
}

const CONFIDENCE_TEXT = {
  high: "Includes an official record from the last 12 months.",
  medium: "No official record in the last 12 months; based on corroborated evidence.",
  low: "No recent official or corroborated record. Treat this score as provisional.",
} as const;

export default async function RestaurantPage({ params }: Props) {
  const { slug } = await params;
  if (!/^[a-z0-9-]{2,120}$/.test(slug)) notFound();
  const [r, t, locale, user] = await Promise.all([repo.getRestaurant(slug), getDict(), getLocale(), isDemoMode ? null : getSessionUser().catch(() => null)]);
  if (!r) notFound();
  const bandLabels = { good: t.good, caution: t.caution, high_risk: t.highRisk, no_data: t.noData };
  const suspension = r.signals.find((s) => s.category === "licence_suspended");
  const by = suspension ? attribution(suspension) : null;

  return (
    <div className="container py-8">
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-muted-foreground">
        <Link href="/restaurants" className="underline-offset-4 hover:underline">{t.restaurants}</Link> <span aria-hidden>/</span> {r.area}
      </nav>

      <header className="grid gap-6 border-b pb-8 md:grid-cols-[auto_1fr] md:items-center">
        <ScoreSeal score={r.score} band={r.band} size="lg" labels={bandLabels} />
        <div className="space-y-3">
          {r.active_suspension && <SuspendedBadge on={r.last_suspended_on} />}
          <h1 className="text-3xl font-bold md:text-4xl">{r.name}</h1>
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground">
            <span className="inline-flex items-center gap-1"><MapPin className="size-4" aria-hidden />{r.area}</span>
            {r.cuisine && <span>{r.cuisine}</span>}
            {r.is_caterer && <span className="inline-flex items-center gap-1"><Store className="size-4" aria-hidden />Caterer</span>}
          </p>
          {r.active_suspension && suspension && (
            <p className="flex max-w-prose items-start gap-2 rounded border border-danger/40 bg-danger-soft px-3 py-2 text-sm">
              <Ban className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden />
              <span><strong className="text-danger">FSSAI licence suspended</strong> on {formatDate(suspension.observed_on)}
                {by?.kind === "authority" ? ` by ${by.text}` : by ? `, as reported by ${by.text}` : ""}. Shown as high risk until a later inspection is on record.
                {suspensionBadge(true, suspension.observed_on)?.kind === "unconfirmed" &&
                  " No clearance or later inspection has been recorded since, so whether it is still closed is unconfirmed."}</span>
            </p>
          )}
          {r.open_alert && (
            <p role="alert" className="flex max-w-prose items-start gap-2 rounded border-2 border-warn bg-warn-soft px-3 py-2 text-sm">
              <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warn" aria-hidden />
              <span>
                <strong className="text-warn">{t.checkin.alertTitle}.</strong>{" "}
                {fmt(t.checkin.alertBody, { n: r.open_alert.open_reporters_48h, date: formatDate(r.open_alert.suspended_on, locale) })}
              </span>
            </p>
          )}
          {!r.active_suspension && r.last_suspended_on && r.cleared_on && (
            <p className="flex max-w-prose items-start gap-2 rounded border border-success/40 bg-success-soft px-3 py-2 text-sm">
              <BadgeCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
              <span>
                <strong className="text-success">{t.clearedAfter} {formatDate(r.cleared_on)}</strong>. The licence suspension of {formatDate(r.last_suspended_on)} is
                no longer active; it stays in the timeline below.
              </span>
            </p>
          )}
          <p className="max-w-prose text-sm text-muted-foreground">
            {r.band === "no_data" ? "We hold no records for this place yet. No record is not the same as a clean record." : CONFIDENCE_TEXT[r.breakdown.confidence]}
            {r.location_precision === "locality" && " The map pin marks the locality named in the source, not the exact address."}
          </p>
          {r.is_demo && <p className="text-sm font-semibold text-warn">This is a fictional demo business used to show how allegations and citizen reports work.</p>}
          <div className="flex flex-wrap gap-2 pt-1">
            <Button asChild><Link href={`/report?restaurant=${r.slug}`}><TriangleAlert aria-hidden />{t.report}</Link></Button>
            <FollowButton restaurantId={r.id} label={t.follow} />
            <Button asChild variant="outline"><Link href={`/r/${r.slug}/sticker`}><Printer aria-hidden />{t.printSticker}</Link></Button>
            <Button asChild variant="outline">
              <a href={whatsappShareUrl(r, `${publicEnv.NEXT_PUBLIC_SITE_URL}/r/${r.slug}`, locale)} target="_blank" rel="noopener noreferrer">
                <Share2 aria-hidden />{t.shareWhatsApp}<span className="sr-only"> (opens in a new tab)</span>
              </a>
            </Button>
          </div>
        </div>
      </header>

      <div className="grid gap-10 py-8 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <section aria-labelledby="timeline-h" className="space-y-4">
          <h2 id="timeline-h" className="text-xl font-semibold">{t.timeline}</h2>
          <p className="text-sm text-muted-foreground">{t.contentLanguageNote}</p>
          {r.signals.length ? (
            <SignalTimeline signals={r.signals} labels={{ ownerReply: t.ownerReply, correctiveAction: t.correctiveAction, sources: t.sources, revoked: t.reopen.timelineRevoked }} />
          ) : (
            <EmptyState icon={FileWarning} title="Nothing recorded yet" action={<Button asChild variant="outline"><Link href={`/report?restaurant=${r.slug}`}>Report what you saw</Link></Button>}>
              No inspection, news report or verified citizen report mentions this place.
            </EmptyState>
          )}
          {r.reports.length > 0 && (
            <div className="space-y-3 pt-6">
              <h3 className="text-lg font-semibold">Citizen reports</h3>
              <ul className="space-y-3">
                {r.reports.map((rep) => (
                  <li key={rep.id} className="border-l-4 border-dashed border-muted-foreground/50 pl-3 text-sm">
                    <p className="font-medium">{CATEGORY_LABEL[rep.category]} <span className="font-normal text-muted-foreground">by {rep.reporter_display}, {formatDate(rep.created_at)}</span></p>
                    <p>{rep.description}</p>
                    <p className="text-xs text-muted-foreground">
                      Photo location check: {rep.geo_check === "pass" ? "taken at the premises" : rep.geo_check === "fail" ? "did not match the premises" : "no location data"}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
        <aside className="space-y-8">
          <ScoreBreakdown result={r.breakdown} title={t.breakdown} />
          <CheckinPanel
            restaurantId={r.id} slug={r.slug} precision={r.location_precision} summary={r.checkins}
            access={isDemoMode ? "demo" : !user ? "signed_out" : !user.emailVerified ? "unconfirmed" : "ready"}
          />
          <section className="space-y-2 border-t pt-6 text-sm">
            <h2 className="text-lg font-semibold">Is this your business?</h2>
            <p className="text-muted-foreground">Claim the listing with your FSSAI licence to reply to each signal, upload proof of fixes and appeal anything inaccurate.</p>
            <Link href={`/owner?claim=${r.slug}`} className="font-semibold text-primary underline">Claim this listing</Link>
          </section>
        </aside>
      </div>
    </div>
  );
}
