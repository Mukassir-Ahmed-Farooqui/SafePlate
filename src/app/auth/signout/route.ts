import { NextResponse } from "next/server";
import { createUserClient } from "@/lib/supabase/server";
import { isDemoMode } from "@/lib/env";

/** POST only (a GET sign-out link could be triggered cross-site); form field scope=global signs out every device. Same-origin forms are enforced by CSP form-action. */
export async function POST(req: Request) {
  const origin = new URL(req.url).origin;
  if (req.headers.get("origin") && req.headers.get("origin") !== origin) return new NextResponse(null, { status: 403 });
  // scope=global (the account page's "sign out everywhere") revokes every session of this user, not just this one.
  const form = await req.formData().catch(() => null);
  const scope = form?.get("scope") === "global" ? "global" : "local";
  if (!isDemoMode) await (await createUserClient()).auth.signOut({ scope });
  return NextResponse.redirect(new URL("/", origin), { status: 303 });
}
