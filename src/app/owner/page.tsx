import type { Metadata } from "next";
import Link from "next/link";
import { Store } from "lucide-react";
import { requireRole } from "@/lib/auth/guard";
import { repo } from "@/lib/data";
import { createUserClient } from "@/lib/supabase/server";
import { ScoreSeal } from "@/components/score-seal";
import { TrustBadge } from "@/components/trust-badge";
import { EmptyState } from "@/components/ui/states";
import { formatDate } from "@/lib/utils";
import type { RestaurantDetail } from "@/lib/data/models";
import { ClaimForm } from "./claim-form";
import { OwnerActions } from "./owner-actions";
import { RevocationOrderForm } from "./revocation-order-form";
import { getDict, getLocale } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n/format";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDict()).owner.title, robots: { index: false } };
}

export default async function OwnerPage({ searchParams }: { searchParams: Promise<{ claim?: string }> }) {
  const { claim } = await searchParams;
  const user = await requireRole("any", "/owner");
  const [t, locale] = await Promise.all([getDict(), getLocale()]);
  const o = t.owner;
  const cat = t.common.cat;
  const demo = user === "demo";

  let owned: RestaurantDetail[] = [];
  let claims: { id: string; status: string; created_at: string; restaurants: { name: string } | null }[] = [];
  if (demo) {
    const d = await repo.getRestaurant("demo-charminar-spice-house");
    owned = d ? [d] : [];
  } else {
    const sb = await createUserClient();
    const [{ data: mine }, { data: cl }] = await Promise.all([
      sb.from("restaurants").select("slug").eq("owner_id", user.id),
      sb.from("claims").select("id, status, created_at, restaurants(name)").eq("user_id", user.id).order("created_at", { ascending: false }),
    ]);
    owned = (await Promise.all((mine ?? []).map((m) => repo.getRestaurant(m.slug)))).filter(Boolean) as RestaurantDetail[];
    claims = (cl ?? []) as unknown as typeof claims;
  }
  const { rows } = await repo.listRestaurants({ limit: 500 });
  const options = rows.filter((r) => !r.claimed).map((r) => ({ id: r.id, slug: r.slug, label: `${r.name}, ${r.area}` }));

  return (
    <div className="container py-8">
      <h1 className="text-3xl font-bold">{o.title}</h1>
      <p className="mt-2 max-w-prose text-muted-foreground">{o.lead}</p>
      {demo && <p className="mt-4 border-s-4 border-warn ps-4 text-sm">{o.demo}</p>}

      <section aria-labelledby="mine-h" className="mt-8 space-y-6">
        <h2 id="mine-h" className="text-xl font-semibold">{o.yourListings}</h2>
        {owned.length === 0 && (
          <EmptyState icon={Store} title={o.noListings}>{o.noListingsBody}</EmptyState>
        )}
        {owned.map((r) => (
          <article key={r.id} className="rounded border bg-surface">
            <header className="flex flex-wrap items-center gap-4 border-b p-4">
              <ScoreSeal score={r.score} band={r.band} size="sm" />
              <div className="flex-1">
                <Link href={`/r/${r.slug}`} className="text-lg font-semibold hover:underline">{r.name}</Link>
                <p className="text-sm text-muted-foreground">{r.area}</p>
              </div>
              <Link href={`/r/${r.slug}/sticker`} className="text-sm font-semibold text-primary underline">{o.printQr}</Link>
            </header>
            <ul>
              {r.signals.filter((s) => s.category !== "inspection_pass").map((s) => (
                <li key={s.id} className="flex flex-wrap items-center gap-3 border-b p-4 last:border-b-0">
                  <TrustBadge tier={s.trust_tier} />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{cat[s.category]} <span className="font-normal text-muted-foreground">{formatDate(s.observed_on, locale)}</span></p>
                    <p className="text-sm text-muted-foreground">{s.summary}</p>
                    {s.corrective && <p className="text-sm text-success">{fmt(o.fixProofStatus, { status: o.correctiveStatus[s.corrective.status] })}</p>}
                    {s.status === "under_appeal" && <p className="text-sm text-warn">{t.common.underAppeal}</p>}
                  </div>
                  <OwnerActions signalId={s.id} title={`${cat[s.category]}, ${formatDate(s.observed_on, locale)}`} disabled={demo} />
                </li>
              ))}
            </ul>
            {r.active_suspension && (() => {
              const susp = r.signals.find((s) => s.category === "licence_suspended" && s.observed_on === r.last_suspended_on);
              if (!susp) return null;
              return susp.corrective?.kind === "revocation_order" && susp.corrective.status !== "rejected" ? (
                <p role="status" className="border-t p-4 text-sm font-medium text-warn">{t.reopen.pending}</p>
              ) : (
                <RevocationOrderForm signalId={susp.id} disabled={demo} />
              );
            })()}
          </article>
        ))}
      </section>

      {claims.length > 0 && (
        <section className="mt-10 space-y-2">
          <h2 className="text-xl font-semibold">{o.yourClaims}</h2>
          <ul className="text-sm">{claims.map((c) => <li key={c.id} className="border-b py-2">{fmt(o.claimLine, { name: c.restaurants?.name ?? "", status: t.acct.status[c.status as keyof typeof t.acct.status] ?? c.status, date: formatDate(c.created_at, locale) })}</li>)}</ul>
        </section>
      )}

      <section aria-labelledby="claim-h" className="mt-10 space-y-4 border-t pt-8">
        <h2 id="claim-h" className="text-xl font-semibold">{o.claimTitle}</h2>
        <ClaimForm options={options} initialSlug={claim} disabled={demo} />
      </section>
    </div>
  );
}
