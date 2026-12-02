import type { Metadata } from "next";
import Link from "next/link";
import { ClipboardCheck, DoorOpen, FileCheck2, Siren } from "lucide-react";
import { createUserClient } from "@/lib/supabase/server";
import { RevocationDecision } from "@/components/staff/revocation-decision";
import { requireRole } from "@/lib/auth/guard";
import { repo } from "@/lib/data";
import { Button } from "@/components/ui/button";
import { formatDate, formatDateTime } from "@/lib/utils";
import { getDict, getLocale } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n/format";

export const metadata: Metadata = { title: "Inspector dashboard", robots: { index: false } };

export default async function InspectorPage() {
  const user = await requireRole(["inspector", "admin"], "/inspector");
  const [queue, outbreaks, { rows }, openAlerts, t, locale] = await Promise.all([
    repo.inspectionQueue(40), repo.listOutbreaks(), repo.listRestaurants({ limit: 500 }), repo.listOpenWhileSuspended(), getDict(), getLocale(),
  ]);
  const nameOf = new Map(rows.map((r) => [r.id, r]));
  // Owners' suspension-revocation orders awaiting an inspector or admin (0015), with 5-minute links to the file.
  type Order = { id: string; description: string; created_at: string; proof_path: string | null; restaurants: { name: string; slug: string } | null; url?: string | null };
  let orders: Order[] = [];
  if (user !== "demo") {
    const sb = await createUserClient();
    const { data } = await sb.from("corrective_actions").select("id, description, created_at, proof_path, restaurants(name, slug)")
      .eq("kind", "revocation_order").in("status", ["submitted", "approved"]).order("created_at");
    orders = (data ?? []) as unknown as Order[];
    for (const o of orders) if (o.proof_path) o.url = (await sb.storage.from("evidence-raw").createSignedUrl(o.proof_path, 300)).data?.signedUrl ?? null;
  }
  return (
    <div className="container py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Inspect next</h1>
          <p className="mt-2 max-w-prose text-muted-foreground">
            Ranked by hygiene deficit, fresh unverified complaints, illness reports, open clusters, time since the last official record and
            live suspensions awaiting compliance checks.
          </p>
        </div>
        <Button asChild size="lg"><Link href="/inspector/field"><ClipboardCheck aria-hidden />Log an inspection</Link></Button>
      </div>
      {user === "demo" && <p className="mt-4 border-l-4 border-warn pl-4 text-sm">Demo preview computed from sample data.</p>}

      {outbreaks.length > 0 && (
        <section aria-labelledby="ob-h" className="mt-8 rounded border border-danger/40 bg-danger-soft p-4">
          <h2 id="ob-h" className="flex items-center gap-2 text-lg font-semibold text-danger"><Siren aria-hidden />Open illness clusters</h2>
          <ul className="mt-2 space-y-2 text-sm">
            {outbreaks.map((o) => (
              <li key={o.id}>
                <strong>{o.count} sickness reports</strong> between {formatDate(o.window_start)} and {formatDate(o.window_end)}, linked to{" "}
                {o.restaurant_ids.map((id, i) => (
                  <span key={id}>{i > 0 && ", "}<Link className="underline" href={`/r/${nameOf.get(id)?.slug ?? ""}`}>{nameOf.get(id)?.name ?? "unknown"}</Link></span>
                ))}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="ows-h" className="mt-8 rounded border border-warn/60 bg-warn-soft p-4">
        <h2 id="ows-h" className="flex items-center gap-2 text-lg font-semibold text-warn"><DoorOpen aria-hidden />{t.checkin.listTitle}</h2>
        <p className="mt-1 max-w-prose text-sm">{t.checkin.listLead}</p>
        {openAlerts.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">{t.checkin.listEmpty}</p>
        ) : (
          <ul className="mt-2 space-y-2 text-sm">
            {openAlerts.map((o) => (
              <li key={o.suspension_id}>
                <Link className="font-semibold underline" href={`/r/${o.slug}`}>{o.name}</Link>{o.area && <span className="text-muted-foreground">, {o.area}</span>}
                <div>{fmt(t.checkin.listRow, { n: o.open_reporters_48h, when: formatDateTime(o.last_open_at, locale), date: formatDate(o.suspended_on, locale) })}</div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="rev-h" className="mt-8 rounded border p-4">
        <h2 id="rev-h" className="flex items-center gap-2 text-lg font-semibold"><FileCheck2 aria-hidden />{t.reopen.listTitle}</h2>
        <p className="mt-1 max-w-prose text-sm text-muted-foreground">{t.reopen.listLead}</p>
        {orders.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">{t.reopen.listEmpty}</p>
        ) : (
          <ul className="mt-2 divide-y">
            {orders.map((o) => (
              <li key={o.id} className="grid gap-2 py-3 text-sm">
                <p>{o.restaurants && <Link className="font-semibold underline" href={`/r/${o.restaurants.slug}`}>{o.restaurants.name}</Link>} <span className="text-muted-foreground">{formatDate(o.created_at, locale)}</span></p>
                <p className="max-w-prose">{o.description}</p>
                {o.url && <a href={o.url} target="_blank" rel="noopener noreferrer" className="text-primary underline">{t.reopen.viewOrder}</a>}
                <RevocationDecision actionId={o.id} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="mt-8 overflow-x-auto rounded border bg-surface">
        <table className="w-full min-w-[760px] text-sm">
          <caption className="sr-only">Inspection priority queue</caption>
          <thead className="border-b bg-muted/60 text-left">
            <tr>
              <th scope="col" className="px-3 py-2">#</th>
              <th scope="col" className="px-3 py-2">Restaurant</th>
              <th scope="col" className="px-3 py-2 text-right">Risk</th>
              <th scope="col" className="px-3 py-2 text-right">Score</th>
              <th scope="col" className="px-3 py-2">Last official record</th>
              <th scope="col" className="px-3 py-2 text-right">Unverified (30 d)</th>
              <th scope="col" className="px-3 py-2 text-right">Illness (7 d)</th>
              <th scope="col" className="px-3 py-2">Flags</th>
            </tr>
          </thead>
          <tbody className="tabular">
            {queue.map((q, i) => (
              <tr key={q.restaurant_id} className="border-b last:border-b-0">
                <td className="px-3 py-2 text-muted-foreground">{i + 1}</td>
                <td className="px-3 py-2"><Link href={`/r/${q.slug}`} className="font-medium hover:underline">{q.name}</Link><div className="text-xs text-muted-foreground">{q.area}</div></td>
                <td className="px-3 py-2 text-right font-bold">{q.risk.toFixed(0)}</td>
                <td className="px-3 py-2 text-right">{Math.round(q.score)}</td>
                <td className="px-3 py-2">{q.last_inspection_on ? formatDate(q.last_inspection_on) : "Never"}</td>
                <td className="px-3 py-2 text-right">{q.open_signals_30d}</td>
                <td className="px-3 py-2 text-right">{q.sickness_7d}</td>
                <td className="px-3 py-2 text-xs">
                  {q.in_outbreak && <span className="mr-1 rounded-sm bg-danger px-1.5 py-0.5 font-semibold text-primary-foreground">Cluster</span>}
                  {q.active_suspension && <span className="rounded-sm border border-danger px-1.5 py-0.5 font-semibold text-danger">Suspended</span>}
                  {q.open_while_suspended && <span className="ms-1 rounded-sm bg-warn px-1.5 py-0.5 font-semibold text-primary-foreground">{t.checkin.flag}</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
