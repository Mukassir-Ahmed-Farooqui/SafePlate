import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient as createSupabaseClient, type SupabaseClient } from "@supabase/supabase-js";
import { isDemoMode, publicEnv } from "@/lib/env";
import { serverEnv } from "@/lib/server/env";
import type { AppRole } from "@/lib/types";

/** User-scoped client: every query runs under the signed-in user's JWT, so RLS applies. */
export async function createUserClient(): Promise<SupabaseClient> {
  if (isDemoMode) throw new Error("Supabase is not configured");
  const store = await cookies();
  return createServerClient(publicEnv.NEXT_PUBLIC_SUPABASE_URL!, publicEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Called from a Server Component: cookies are read-only there; proxy.ts refreshes the session.
        }
      },
    },
  });
}

/**
 * Service-role client. Bypasses RLS — only call it AFTER the route has authenticated the user and
 * checked their role. Server-only module: importing it from a client component fails the build.
 */
export function createAdminClient(): SupabaseClient {
  if (isDemoMode || !serverEnv.SUPABASE_SERVICE_ROLE_KEY) throw new Error("Service role not configured");
  return createSupabaseClient(publicEnv.NEXT_PUBLIC_SUPABASE_URL!, serverEnv.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export interface SessionUser {
  id: string;
  email: string | null;
  role: AppRole;
  /** True once the address is confirmed (password sign-up link, magic link, or email change). */
  emailVerified: boolean;
}

/** Verifies the session with Supabase Auth (getUser hits the auth server; never trust getSession alone). */
export async function getSessionUser(): Promise<SessionUser | null> {
  if (isDemoMode) return null;
  const supabase = await createUserClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  const { data: profile } = await supabase.from("profiles").select("role, deleted_at").eq("id", data.user.id).maybeSingle();
  if (profile?.deleted_at) return null; // deleted accounts are never treated as signed in
  return { id: data.user.id, email: data.user.email ?? null, role: (profile?.role as AppRole) ?? "citizen", emailVerified: !!data.user.email_confirmed_at };
}

/** Anonymous read-only client (anon key, no cookies). RLS treats it as the `anon` role. */
export function createPublicClient(): SupabaseClient {
  if (isDemoMode) throw new Error("Supabase is not configured");
  return createSupabaseClient(publicEnv.NEXT_PUBLIC_SUPABASE_URL!, publicEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
