import Link from "next/link";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CATEGORY_LABEL } from "@/lib/scoring/constants";
import type { AccountData } from "@/lib/account/load";
import type { ViolationCategory } from "@/lib/types";
import { formatDate } from "@/lib/utils";

const STATUS_TEXT: Record<string, { label: string; cls: string }> = {
  pending: { label: "Awaiting moderation", cls: "bg-warn-soft text-warn" },
  approved: { label: "Published", cls: "bg-success-soft text-success" },
  rejected: { label: "Not published", cls: "bg-muted text-muted-foreground" },
};

function Status({ s }: { s: string }) {
  const v = STATUS_TEXT[s] ?? { label: s, cls: "bg-muted text-muted-foreground" };
  return <span className={`rounded-sm px-2 py-0.5 text-xs font-semibold ${v.cls}`}>{v.label}</span>;
}

function Place({ r }: { r: { name: string; slug: string } | null }) {
  return r ? <Link href={`/r/${r.slug}`} className="font-semibold hover:text-primary hover:underline">{r.name}</Link> : <span className="text-muted-foreground">Removed listing</span>;
}

/** My activity: own reports with moderation status, follows, and (for owners or anyone who applied) claims. */
export function Activity({ data, showClaims }: { data: AccountData; showClaims: boolean }) {
  const empty = (text: string, href: string, cta: string) => (
    <p className="text-sm text-muted-foreground">{text} <Link href={href} className="font-semibold text-primary underline">{cta}</Link></p>
  );
  return (
    <Tabs defaultValue="reports">
      <TabsList aria-label="My activity">
        <TabsTrigger value="reports">My reports ({data.reports.length})</TabsTrigger>
        <TabsTrigger value="follows">Following ({data.follows.length})</TabsTrigger>
        {showClaims && <TabsTrigger value="claims">My claims ({data.claims.length})</TabsTrigger>}
      </TabsList>
      <TabsContent value="reports">
        {data.reports.length === 0 ? empty("You have not sent a report yet.", "/report", "Report a problem") : (
          <ul className="divide-y">
            {data.reports.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3">
                <Place r={r.restaurant} />
                <span className="text-sm">{CATEGORY_LABEL[r.category as ViolationCategory] ?? r.category}</span>
                <time className="text-sm text-muted-foreground" dateTime={r.created_at}>{formatDate(r.created_at)}</time>
                <Status s={r.status} />
              </li>
            ))}
          </ul>
        )}
      </TabsContent>
      <TabsContent value="follows">
        {data.follows.length === 0 ? empty("You are not following any place.", "/restaurants", "Find a restaurant") : (
          <ul className="divide-y">
            {data.follows.map((f) => (
              <li key={f.id} className="flex flex-wrap items-center gap-x-3 py-3">
                {f.restaurant ? <Place r={f.restaurant} /> : <span className="font-semibold">{f.area ?? "Area"} (locality)</span>}
                <span className="text-sm text-muted-foreground">by {f.channel}</span>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-sm"><Link href="/alerts" className="text-primary underline">Manage alerts</Link></p>
      </TabsContent>
      {showClaims && (
        <TabsContent value="claims">
          {data.claims.length === 0 ? empty("No listing claims.", "/owner", "Claim your business") : (
            <ul className="divide-y">
              {data.claims.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3">
                  <Place r={c.restaurant} />
                  <time className="text-sm text-muted-foreground" dateTime={c.created_at}>{formatDate(c.created_at)}</time>
                  <Status s={c.status} />
                </li>
              ))}
            </ul>
          )}
        </TabsContent>
      )}
    </Tabs>
  );
}
