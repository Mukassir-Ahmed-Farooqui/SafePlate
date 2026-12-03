import Link from "next/link";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { AccountData } from "@/lib/account/load";
import type { ViolationCategory } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { fmt } from "@/lib/i18n/format";
import type { Dict, Locale } from "@/lib/i18n/dictionaries";

const STATUS_CLS: Record<string, string> = {
  pending: "bg-warn-soft text-warn",
  approved: "bg-success-soft text-success",
  published: "bg-success-soft text-success",
  rejected: "bg-muted text-muted-foreground",
};

function Status({ s, t }: { s: string; t: Dict }) {
  const label = t.acct.status[s as keyof Dict["acct"]["status"]] ?? s;
  return <span className={`rounded-sm px-2 py-0.5 text-xs font-semibold ${STATUS_CLS[s] ?? "bg-muted text-muted-foreground"}`}>{label}</span>;
}

function Place({ r, t }: { r: { name: string; slug: string } | null; t: Dict }) {
  return r ? <Link href={`/r/${r.slug}`} className="font-semibold hover:text-primary hover:underline">{r.name}</Link> : <span className="text-muted-foreground">{t.acct.removedListing}</span>;
}

/** My activity: own reports with moderation status, follows, and (for owners or anyone who applied) claims. */
export function Activity({ data, showClaims, t, locale }: { data: AccountData; showClaims: boolean; t: Dict; locale: Locale }) {
  const c = t.acct;
  const empty = (text: string, href: string, cta: string) => (
    <p className="text-sm text-muted-foreground">{text} <Link href={href} className="font-semibold text-primary underline">{cta}</Link></p>
  );
  return (
    <Tabs defaultValue="reports">
      <TabsList aria-label={c.activity}>
        <TabsTrigger value="reports">{fmt(c.myReports, { n: data.reports.length })}</TabsTrigger>
        <TabsTrigger value="follows">{fmt(c.following, { n: data.follows.length })}</TabsTrigger>
        {showClaims && <TabsTrigger value="claims">{fmt(c.myClaims, { n: data.claims.length })}</TabsTrigger>}
      </TabsList>
      <TabsContent value="reports">
        {data.reports.length === 0 ? empty(c.noReports, "/report", t.report) : (
          <ul className="divide-y">
            {data.reports.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3">
                <Place r={r.restaurant} t={t} />
                <span className="text-sm">{t.common.cat[r.category as ViolationCategory] ?? r.category}</span>
                <time className="text-sm text-muted-foreground" dateTime={r.created_at}>{formatDate(r.created_at, locale)}</time>
                <Status s={r.status} t={t} />
              </li>
            ))}
          </ul>
        )}
      </TabsContent>
      <TabsContent value="follows">
        {data.follows.length === 0 ? empty(c.notFollowing, "/restaurants", c.findRestaurant) : (
          <ul className="divide-y">
            {data.follows.map((f) => (
              <li key={f.id} className="flex flex-wrap items-center gap-x-3 py-3">
                {f.restaurant ? <Place r={f.restaurant} t={t} /> : <span className="font-semibold">{fmt(c.locality, { area: f.area ?? c.areaFallback })}</span>}
                <span className="text-sm text-muted-foreground">{fmt(c.byChannel, { channel: f.channel })}</span>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-sm"><Link href="/alerts" className="text-primary underline">{c.manageAlerts}</Link></p>
      </TabsContent>
      {showClaims && (
        <TabsContent value="claims">
          {data.claims.length === 0 ? empty(c.noClaims, "/owner", c.claimBusiness) : (
            <ul className="divide-y">
              {data.claims.map((cl) => (
                <li key={cl.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3">
                  <Place r={cl.restaurant} t={t} />
                  <time className="text-sm text-muted-foreground" dateTime={cl.created_at}>{formatDate(cl.created_at, locale)}</time>
                  <Status s={cl.status} t={t} />
                </li>
              ))}
            </ul>
          )}
        </TabsContent>
      )}
    </Tabs>
  );
}
