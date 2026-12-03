import type { Metadata } from "next";
import Link from "next/link";
import { isDemoMode } from "@/lib/env";
import { getSessionUser } from "@/lib/supabase/server";
import { NewPasswordForm } from "@/components/forms/new-password-form";
import { getDict } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n/format";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDict()).auth.resetTitle, robots: { index: false } };
}

/** Landing page of the recovery link: /auth/callback has already exchanged the code for a session. */
export default async function ResetPasswordPage() {
  const [user, t] = await Promise.all([isDemoMode ? null : getSessionUser(), getDict()]);
  const a = t.auth;
  return (
    <div className="container max-w-md py-12">
      <h1 className="text-3xl font-bold">{a.resetTitle}</h1>
      {user ? (
        <>
          <p className="mt-2 text-muted-foreground">{fmt(a.resetFor, { email: user.email ?? "" })}</p>
          <div className="mt-6"><NewPasswordForm done="/account?password=changed" /></div>
        </>
      ) : (
        <p role="alert" className="mt-6 border-s-4 border-danger ps-4">
          {a.resetInvalid} <Link href="/forgot-password" className="font-semibold text-primary underline">{a.requestNew}</Link>
        </p>
      )}
    </div>
  );
}
