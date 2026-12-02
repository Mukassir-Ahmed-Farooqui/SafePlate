import type { Metadata } from "next";
import Link from "next/link";
import { repo } from "@/lib/data";
import { getSessionUser } from "@/lib/supabase/server";
import { isDemoMode } from "@/lib/env";
import { Button } from "@/components/ui/button";
import { ReportForm } from "./report-form";

export const metadata: Metadata = { title: "Report a hygiene problem" };

export default async function ReportPage({ searchParams }: { searchParams: Promise<{ restaurant?: string }> }) {
  const { restaurant } = await searchParams;
  const [user, { rows }] = await Promise.all([getSessionUser(), repo.listRestaurants({ limit: 500 })]);
  const options = rows.map((r) => ({ id: r.id, slug: r.slug, label: `${r.name}, ${r.area}` })).sort((a, b) => a.label.localeCompare(b.label));
  return (
    <div className="container max-w-3xl py-8">
      <h1 className="text-3xl font-bold">Report a hygiene problem</h1>
      <p className="mt-2 max-w-prose text-muted-foreground">
        Tell us what you saw or experienced. A photo taken at the premises carries more weight: we check its location data, then remove
        it before anything is published. Reports are reviewed by a moderator before they appear, and the business gets a right of reply.
      </p>
      {!isDemoMode && !user ? (
        <div className="mt-8 space-y-3 border-l-4 border-primary pl-4">
          <p className="font-medium">Sign in to send a report. Your name is never shown unless you choose to show it.</p>
          <Button asChild><Link href="/login?next=/report">Sign in with email</Link></Button>
        </div>
      ) : user && !user.emailVerified ? (
        <div className="mt-8 space-y-3 border-l-4 border-warn pl-4">
          <p className="font-medium">Confirm your email address to send a report.</p>
          <p className="text-sm text-muted-foreground">We sent a confirmation link to {user.email}. Open it, then come back to this page.</p>
          <Button asChild variant="outline"><Link href="/account">Account settings</Link></Button>
        </div>
      ) : (
        <ReportForm options={options} initialSlug={restaurant} demo={isDemoMode} />
      )}
    </div>
  );
}
