import "server-only";
import { createUserClient, type SessionUser } from "@/lib/supabase/server";
import type { Locale } from "@/lib/i18n/dictionaries";

export interface AccountData {
  profile: { displayName: string | null; homeAreaId: string | null; preferredLocale: Locale | null; createdAt: string | null };
  reports: { id: string; category: string; status: string; created_at: string; restaurant: { name: string; slug: string } | null }[];
  follows: { id: string; channel: string; restaurant: { name: string; slug: string } | null; area: string | null }[];
  claims: { id: string; status: string; created_at: string; restaurant: { name: string; slug: string } | null }[];
}

/** Everything the account page shows, read under the user's own JWT so RLS limits it to their rows. */
export async function loadAccount(user: SessionUser): Promise<AccountData> {
  const sb = await createUserClient();
  const [p, r, f, c] = await Promise.all([
    sb.from("profiles").select("display_name, home_area_id, preferred_locale, created_at").eq("id", user.id).maybeSingle(),
    sb.from("citizen_reports").select("id, category, status, created_at, restaurants(name, slug)").eq("reporter_id", user.id).order("created_at", { ascending: false }).limit(50),
    sb.from("follows").select("id, channel, restaurants(name, slug), areas(name)").eq("user_id", user.id).order("created_at", { ascending: false }),
    sb.from("claims").select("id, status, created_at, restaurants(name, slug)").eq("user_id", user.id).order("created_at", { ascending: false }),
  ]);
  for (const q of [p, r, f, c]) if (q.error) throw q.error;
  type R = { name: string; slug: string } | null;
  return {
    profile: {
      displayName: p.data?.display_name ?? null, homeAreaId: p.data?.home_area_id ?? null,
      preferredLocale: (p.data?.preferred_locale as Locale | null) ?? null, createdAt: p.data?.created_at ?? null,
    },
    reports: ((r.data ?? []) as unknown as (Omit<AccountData["reports"][number], "restaurant"> & { restaurants: R })[]).map(({ restaurants, ...x }) => ({ ...x, restaurant: restaurants })),
    follows: ((f.data ?? []) as unknown as { id: string; channel: string; restaurants: R; areas: { name: string } | null }[])
      .map((x) => ({ id: x.id, channel: x.channel, restaurant: x.restaurants, area: x.areas?.name ?? null })),
    claims: ((c.data ?? []) as unknown as (Omit<AccountData["claims"][number], "restaurant"> & { restaurants: R })[]).map(({ restaurants, ...x }) => ({ ...x, restaurant: restaurants })),
  };
}
