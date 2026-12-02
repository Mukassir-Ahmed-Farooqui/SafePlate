import type { Metadata } from "next";
import Link from "next/link";
import { isDemoMode } from "@/lib/env";
import { getSessionUser } from "@/lib/supabase/server";
import { NewPasswordForm } from "@/components/forms/new-password-form";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false } };

/** Landing page of the recovery link: /auth/callback has already exchanged the code for a session. */
export default async function ResetPasswordPage() {
  const user = isDemoMode ? null : await getSessionUser();
  return (
    <div className="container max-w-md py-12">
      <h1 className="text-3xl font-bold">Choose a new password</h1>
      {user ? (
        <>
          <p className="mt-2 text-muted-foreground">For {user.email}. You stay signed in on this device afterwards.</p>
          <div className="mt-6"><NewPasswordForm done="/account?password=changed" /></div>
        </>
      ) : (
        <p role="alert" className="mt-6 border-l-4 border-danger pl-4">
          This reset link is invalid, used or expired. <Link href="/forgot-password" className="font-semibold text-primary underline">Request a new one</Link>.
        </p>
      )}
    </div>
  );
}
