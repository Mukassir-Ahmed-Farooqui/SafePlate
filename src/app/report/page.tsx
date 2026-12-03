import type { Metadata } from "next";
import Link from "next/link";
import { repo } from "@/lib/data";
import { getSessionUser } from "@/lib/supabase/server";
import { isDemoMode } from "@/lib/env";
import { Button } from "@/components/ui/button";
import { ReportForm } from "./report-form";
import { getDict } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n/format";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDict()).reportPage.title };
}

export default async function ReportPage({ searchParams }: { searchParams: Promise<{ restaurant?: string }> }) {
  const { restaurant } = await searchParams;
  const [user, { rows }, t] = await Promise.all([getSessionUser(), repo.listRestaurants({ limit: 500 }), getDict()]);
  const p = t.reportPage;
  const options = rows.map((r) => ({ id: r.id, slug: r.slug, label: `${r.name}, ${r.area}` })).sort((a, b) => a.label.localeCompare(b.label));
  return (
    <div className="container max-w-3xl py-8">
      <h1 className="text-3xl font-bold">{p.title}</h1>
      <p className="mt-2 max-w-prose text-muted-foreground">{p.lead}</p>
      {!isDemoMode && !user ? (
        <div className="mt-8 space-y-3 border-s-4 border-primary ps-4">
          <p className="font-medium">{p.signInPrompt}</p>
          <Button asChild><Link href="/login?next=/report">{p.signInBtn}</Link></Button>
        </div>
      ) : user && !user.emailVerified ? (
        <div className="mt-8 space-y-3 border-s-4 border-warn ps-4">
          <p className="font-medium">{p.confirmPrompt}</p>
          <p className="text-sm text-muted-foreground">{fmt(p.confirmSent, { email: user.email ?? "" })}</p>
          <Button asChild variant="outline"><Link href="/account">{p.accountSettings}</Link></Button>
        </div>
      ) : (
        <ReportForm options={options} initialSlug={restaurant} demo={isDemoMode} />
      )}
    </div>
  );
}
