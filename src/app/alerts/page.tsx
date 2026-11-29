import type { Metadata } from "next";
import Link from "next/link";
import { BellOff } from "lucide-react";
import { requireRole } from "@/lib/auth/guard";
import { createUserClient } from "@/lib/supabase/server";
import { repo } from "@/lib/data";
import { EmptyState } from "@/components/ui/states";
import { AreaFollow, FollowList, TelegramLink } from "./alerts-client";

export const metadata: Metadata = { title: "Alerts", robots: { index: false } };

export default async function AlertsPage() {
  const user = await requireRole("any", "/alerts");
  const areas = await repo.listAreas();
  let follows: { id: string; restaurant: { name: string; slug: string } | null; area: string | null; channel: string }[] = [];
  let telegramLinked = false;
  if (user !== "demo") {
    const sb = await createUserClient();
    const [{ data }, { data: tg }] = await Promise.all([
      sb.from("follows").select("id, channel, restaurants(name, slug), areas(name)").order("created_at", { ascending: false }),
      sb.from("telegram_links").select("chat_id").maybeSingle(),
    ]);
    follows = ((data ?? []) as unknown as { id: string; channel: string; restaurants: { name: string; slug: string } | null; areas: { name: string } | null }[])
      .map((f) => ({ id: f.id, channel: f.channel, restaurant: f.restaurants, area: f.areas?.name ?? null }));
    telegramLinked = !!tg?.chat_id;
  }
  return (
    <div className="container max-w-3xl py-8">
      <h1 className="text-3xl font-bold">Alerts</h1>
      <p className="mt-2 text-muted-foreground">Get an email or Telegram message when something new is recorded for a place or locality you follow.</p>
      <section className="mt-8 space-y-3">
        <h2 className="text-xl font-semibold">You follow</h2>
        {follows.length === 0 ? (
          <EmptyState icon={BellOff} title="Not following anything yet">Use Follow on any restaurant page, or pick a locality below.</EmptyState>
        ) : (
          <FollowList follows={follows} />
        )}
      </section>
      <section className="mt-8 space-y-3">
        <h2 className="text-xl font-semibold">Follow a locality</h2>
        <AreaFollow areas={areas.map((a) => ({ id: a.id, name: a.name }))} disabled={user === "demo"} />
      </section>
      <section className="mt-8 space-y-3">
        <h2 className="text-xl font-semibold">Telegram</h2>
        {telegramLinked ? <p>Your Telegram account is linked.</p> : <TelegramLink disabled={user === "demo"} />}
        <p className="text-sm text-muted-foreground">You can also message the bot <code>/score restaurant name</code> any time. <Link className="underline" href="/privacy">How we use your contact details</Link></p>
      </section>
    </div>
  );
}
