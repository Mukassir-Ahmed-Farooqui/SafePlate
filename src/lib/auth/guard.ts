import "server-only";
import { redirect } from "next/navigation";
import { isDemoMode } from "@/lib/env";
import { getSessionUser, type SessionUser } from "@/lib/supabase/server";
import type { AppRole } from "@/lib/types";

/**
 * Server-side gate for portal pages. proxy.ts already redirects, but pages must not rely on it.
 * In demo mode there is no user; portals render a read-only preview of fictional data.
 */
export async function requireRole(roles: readonly AppRole[] | "any", next: string): Promise<SessionUser | "demo"> {
  if (isDemoMode) return "demo";
  const user = await getSessionUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  if (roles !== "any" && !roles.includes(user.role)) redirect("/forbidden");
  return user;
}
