import type { AppRole } from "@/lib/types";

/** Which roles may open which portal. Used by proxy.ts AND re-checked in each page/route (defence in depth). */
export const PORTAL_ROLES: Record<"/owner" | "/inspector" | "/admin", readonly AppRole[]> = {
  "/owner": ["owner", "admin"],
  "/inspector": ["inspector", "admin"],
  "/admin": ["moderator", "admin"],
};

export function portalFor(pathname: string): keyof typeof PORTAL_ROLES | null {
  for (const p of Object.keys(PORTAL_ROLES) as (keyof typeof PORTAL_ROLES)[]) {
    if (pathname === p || pathname.startsWith(`${p}/`)) return p;
  }
  return null;
}

export function canAccess(role: AppRole | null | undefined, pathname: string): boolean {
  const portal = portalFor(pathname);
  if (!portal) return true;
  return !!role && PORTAL_ROLES[portal].includes(role);
}

/** Only same-site relative paths are allowed as post-login redirects (prevents open redirects). */
export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return "/";
  // URL parsers silently drop tab/CR/LF and treat "\\" as "/", so "/\t/evil.com" would become "//evil.com".
  if (/[\u0000-\u001f\u007f\\]/.test(next)) return "/";
  if (new URL(next, "https://same-origin.invalid").origin !== "https://same-origin.invalid") return "/";
  return next;
}

/** Where Supabase email links (sign-up confirmation, recovery, email change) land: our callback, then `next`. */
export function authCallbackUrl(siteUrl: string, next: string): string {
  const url = new URL("/auth/callback", siteUrl);
  url.searchParams.set("next", safeNextPath(next));
  return url.toString();
}
