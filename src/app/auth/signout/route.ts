import { NextResponse } from "next/server";
import { createUserClient } from "@/lib/supabase/server";
import { isDemoMode } from "@/lib/env";

/** POST only (a GET sign-out link could be triggered cross-site). Same-origin forms are enforced by CSP form-action. */
export async function POST(req: Request) {
  const origin = new URL(req.url).origin;
  if (req.headers.get("origin") && req.headers.get("origin") !== origin) return new NextResponse(null, { status: 403 });
  if (!isDemoMode) await (await createUserClient()).auth.signOut();
  return NextResponse.redirect(new URL("/", origin), { status: 303 });
}
