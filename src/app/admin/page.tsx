import type { Metadata } from "next";
import Link from "next/link";
import { Clock, Inbox } from "lucide-react";
import seed from "../../../data/seed.json";
import { requireRole } from "@/lib/auth/guard";
import { safeNextPath } from "@/lib/auth/roles";
import { createUserClient } from "@/lib/supabase/server";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState } from "@/components/ui/states";
import { formatDate } from "@/lib/utils";
import { getDict, getLocale } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n/format";
import { AppealDecision, DecisionButtons } from "./decision-buttons";
import { RevocationDecision } from "@/components/staff/revocation-decision";

/* eslint-disable react-hooks/purity -- Server Component rendered once per request: Date.now() is the request time, there is no client re-render to destabilise. */

export const metadata: Metadata = { title: "Moderation", robots: { index: false } };

type QueueItem = { id: string; item_type: string; item_id: string; sla_due_at: string; created_at: string; restaurant_id: string | null; detail: string; evidenceUrl?: string | null; revocation?: boolean };

function Sla({ due }: { due: string }) {
  const hours = Math.round((Date.parse(due) - Date.now()) / 3_600_000);
  const overdue = hours < 0;
  return (
    <span className={`inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-xs font-semibold ${overdue ? "bg-danger text-primary-foreground" : hours < 12 ? "bg-warn-soft text-warn" : "bg-muted text-muted-foreground"}`}>
      <Clock className="size-3.5" aria-hidden />{overdue ? `Overdue by ${-hours} h` : `Due in ${hours} h`}
    </span>
  );
}

export default async function AdminPage() {
  const user = await requireRole(["moderator", "admin"], "/admin");
  const [t, locale] = await Promise.all([getDict(), getLocale()]);
  const demo = user === "demo";
  let queue: QueueItem[] = [];
  let appeals: { id: string; grounds: string; filed_at: string; sla_due_at: string; signal_id: string }[] = [];
  let takedowns: { id: string; requester_name: string; target_url: string; reason: string; created_at: string; status: string }[] = [];
  let audit: { id: number; at: string; action: string; entity: string; entity_id: string | null }[] = [];

  if (demo) {
    queue = seed.reports.filter((r) => r.status === "pending").map((r) => ({
      id: r.id, item_type: "citizen_report", item_id: r.id, restaurant_id: r.restaurant_id, detail: r.description,
      created_at: new Date(Date.now() - r.hours_ago * 3.6e6).toISOString(), sla_due_at: new Date(Date.now() + (48 - r.hours_ago) * 3.6e6).toISOString(),
    }));
  } else {
    const sb = await createUserClient();
    const { data: q } = await sb.from("moderation_queue").select("*").eq("status", "open").order("sla_due_at").limit(100);
    const items = (q ?? []) as QueueItem[];
    // Fetch a readable summary per item, plus 5-minute signed URLs for private evidence (staff-only storage policy).
    for (const it of items) {
      if (it.item_type === "open_while_suspended") {
        // item_id is the suspension signal; the view row disappears once the 48-hour window passes.
        const { data: o } = await sb.from("open_while_suspended").select("name, suspended_on, open_reporters_48h").eq("suspension_id", it.item_id).maybeSingle();
        const { data: r } = o ? { data: null } : await sb.from("restaurants").select("name").eq("id", it.restaurant_id ?? "").maybeSingle();
        const { data: s } = o ? { data: null } : await sb.from("signals").select("observed_on").eq("id", it.item_id).maybeSingle();
        it.detail = fmt(t.checkin.queueDetail, {
          n: o?.open_reporters_48h ?? 2, name: o?.name ?? r?.name ?? "", date: formatDate(o?.suspended_on ?? s?.observed_on ?? it.created_at, locale),
        });
        continue;
      }
      const table = { citizen_report: "citizen_reports", business_response: "business_responses", corrective_action: "corrective_actions", claim: "claims", appeal: "appeals", takedown: "takedown_requests" }[it.item_type]!;
      const { data } = await sb.from(table).select("*").eq("id", it.item_id).maybeSingle();
      const row = (data ?? {}) as Record<string, string | null>;
      it.revocation = row.kind === "revocation_order";
      it.detail = row.description ?? row.body ?? row.grounds ?? row.reason ?? (row.fssai_licence ? `FSSAI licence ${row.fssai_licence}` : "");
      const path = row.photo_path ?? row.proof_path ?? row.evidence_path;
      if (path) it.evidenceUrl = (await sb.storage.from("evidence-raw").createSignedUrl(path, 300)).data?.signedUrl ?? null;
    }
    queue = items.filter((i) => i.item_type !== "appeal" && i.item_type !== "takedown");
    const [{ data: ap }, { data: td }] = await Promise.all([
      sb.from("appeals").select("id, grounds, filed_at, sla_due_at, signal_id").eq("status", "open").order("sla_due_at"),
      sb.from("takedown_requests").select("id, requester_name, target_url, reason, created_at, status").eq("status", "received").order("created_at"),
    ]);
    appeals = ap ?? [];
    takedowns = td ?? [];
    if (user.role === "admin") audit = ((await sb.from("audit_log").select("id, at, action, entity, entity_id").order("id", { ascending: false }).limit(50)).data ?? []);
  }

  return (
    <div className="container py-8">
      <h1 className="text-3xl font-bold">Moderation</h1>
      <p className="mt-2 max-w-prose text-muted-foreground">Every item has a service-level deadline. Decisions are written to the append-only audit log.</p>
      {demo && <p className="mt-4 border-l-4 border-warn pl-4 text-sm">Demo preview: decisions are disabled.</p>}
      <Tabs defaultValue="queue" className="mt-6">
        <TabsList>
          <TabsTrigger value="queue">Queue ({queue.length})</TabsTrigger>
          <TabsTrigger value="appeals">Appeals ({appeals.length})</TabsTrigger>
          <TabsTrigger value="takedown">Takedown requests ({takedowns.length})</TabsTrigger>
          {!demo && user.role === "admin" && <TabsTrigger value="audit">Audit log</TabsTrigger>}
        </TabsList>
        <TabsContent value="queue">
          {queue.length === 0 ? <EmptyState icon={Inbox} title="Queue is clear">New reports, replies, fix proofs and claims appear here.</EmptyState> : (
            <ul>
              {queue.map((q) => (
                <li key={q.id} className="grid gap-2 border-b py-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold">{q.item_type === "open_while_suspended" ? t.checkin.queueLabel : q.revocation ? t.reopen.queueLabel : q.item_type.replace("_", " ")}</span>
                    <Sla due={q.sla_due_at} />
                    <span className="text-xs text-muted-foreground">received {formatDate(q.created_at)}</span>
                  </div>
                  <p className="max-w-prose text-sm">{q.detail}</p>
                  {q.evidenceUrl && <a href={q.evidenceUrl} target="_blank" rel="noopener noreferrer" className="text-sm text-primary underline">View private evidence (link valid 5 minutes)</a>}
                  {q.revocation ? (
                    !demo && user.role === "admin" ? <RevocationDecision actionId={q.item_id} /> : <p className="text-sm text-muted-foreground">{t.reopen.staffOnly}</p>
                  ) : (
                    <DecisionButtons itemType={q.item_type} itemId={q.item_id} disabled={demo} />
                  )}
                </li>
              ))}
            </ul>
          )}
        </TabsContent>
        <TabsContent value="appeals">
          {appeals.length === 0 ? <EmptyState icon={Inbox} title="No open appeals" /> : (
            <ul>{appeals.map((a) => (
              <li key={a.id} className="grid gap-2 border-b py-4">
                <div className="flex items-center gap-2"><Sla due={a.sla_due_at} /><span className="text-xs text-muted-foreground">filed {formatDate(a.filed_at)}</span></div>
                <p className="max-w-prose text-sm">{a.grounds}</p>
                <AppealDecision appealId={a.id} disabled={demo} />
              </li>
            ))}</ul>
          )}
        </TabsContent>
        <TabsContent value="takedown">
          {takedowns.length === 0 ? <EmptyState icon={Inbox} title="No pending requests" /> : (
            <ul>{takedowns.map((t) => (
              <li key={t.id} className="border-b py-4 text-sm">
                <p className="font-medium">{t.requester_name} about <Link className="underline" href={safeNextPath(t.target_url)}>{t.target_url}</Link></p>
                <p className="max-w-prose">{t.reason}</p>
                <p className="text-xs text-muted-foreground">{formatDate(t.created_at)}. Respond by email within 72 hours.</p>
              </li>
            ))}</ul>
          )}
        </TabsContent>
        <TabsContent value="audit">
          <ol className="font-[tabular-nums] text-sm">{audit.map((a) => <li key={a.id} className="border-b py-1">{new Date(a.at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}: {a.action} {a.entity} {a.entity_id}</li>)}</ol>
        </TabsContent>
      </Tabs>
    </div>
  );
}
