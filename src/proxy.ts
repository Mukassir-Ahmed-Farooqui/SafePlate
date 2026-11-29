import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { canAccess, portalFor } from "@/lib/auth/roles";
import type { AppRole } from "@/lib/types";

/**
 * Runs before every page/API request:
 *  1. per-request CSP nonce + strict security headers
 *  2. Supabase session refresh (@supabase/ssr cookie rotation)
 *  3. role gate for /owner, /inspector, /admin (pages and API routes re-check — this is not the only guard)
 */
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

function csp(nonce: string): string {
  const supabase = SUPABASE_URL ? new URL(SUPABASE_URL).origin : "";
  const supabaseWs = supabase.replace(/^https:/, "wss:");
  const dev = process.env.NODE_ENV !== "production";
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' https://challenges.cloudflare.com${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'", // Leaflet and Radix set inline style attributes
    `img-src 'self' data: blob: https://tile.openstreetmap.org https://*.tile.openstreetmap.org ${supabase}`.trim(),
    "font-src 'self'",
    `connect-src 'self' ${supabase} ${supabaseWs} https://challenges.cloudflare.com`.trim(),
    "frame-src https://challenges.cloudflare.com",
    "worker-src 'self'",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(dev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");
}

export async function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const policy = csp(nonce);
  const reqHeaders = new Headers(request.headers);
  reqHeaders.set("x-nonce", nonce);
  reqHeaders.set("content-security-policy", policy);

  let response = NextResponse.next({ request: { headers: reqHeaders } });
  let role: AppRole | null = null;
  let signedIn = false;

  if (SUPABASE_URL && SUPABASE_ANON) {
    const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (list) => {
          list.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request: { headers: reqHeaders } });
          list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    });
    const { data } = await supabase.auth.getUser(); // validates the JWT with Supabase Auth
    if (data.user) {
      signedIn = true;
      if (portalFor(request.nextUrl.pathname)) {
        const { data: p } = await supabase.from("profiles").select("role").eq("id", data.user.id).maybeSingle();
        role = (p?.role as AppRole) ?? "citizen";
      }
    }

    const portal = portalFor(request.nextUrl.pathname);
    // /owner is open to any signed-in user so a citizen can start a claim; its pages gate owner-only parts.
    const allowed = portal === "/owner" ? signedIn : canAccess(role, request.nextUrl.pathname);
    if (portal && !allowed) {
      const url = request.nextUrl.clone();
      url.pathname = signedIn ? "/forbidden" : "/login";
      url.search = signedIn ? "" : `?next=${encodeURIComponent(request.nextUrl.pathname)}`;
      response = NextResponse.redirect(url);
    }
  }

  response.headers.set("Content-Security-Policy", policy);
  return response;
}

export const config = {
  matcher: [
    // everything except static assets and the service worker
    "/((?!_next/static|_next/image|icons/|sw.js|favicon.ico|robots.txt|sitemap.xml).*)",
  ],
};
