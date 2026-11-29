import { NextResponse } from "next/server";
import { createUserClient } from "@/lib/supabase/server";
import { safeNextPath } from "@/lib/auth/roles";
import { isDemoMode } from "@/lib/env";

/** Magic-link landing: exchanges the one-time code for a session cookie, then redirects to a same-site path only. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const next = safeNextPath(url.searchParams.get("next"));
  if (isDemoMode || !code || code.length > 512) return NextResponse.redirect(new URL("/login?error=1", url.origin));
  const supabase = await createUserClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  return NextResponse.redirect(new URL(error ? "/login?error=1" : next, url.origin));
}
