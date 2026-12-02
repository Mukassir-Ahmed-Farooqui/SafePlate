import type { Metadata } from "next";
import Link from "next/link";
import { isDemoMode } from "@/lib/env";
import { ForgotForm } from "./forgot-form";

export const metadata: Metadata = { title: "Reset your password", robots: { index: false } };

export default function ForgotPasswordPage() {
  return (
    <div className="container max-w-md py-12">
      <h1 className="text-3xl font-bold">Reset your password</h1>
      <p className="mt-2 text-muted-foreground">Enter your account email. We send a link that lets you choose a new password; it works once and expires in one hour.</p>
      {isDemoMode ? <p className="mt-6 border-l-4 border-warn pl-4">Accounts are off in demo mode.</p> : <ForgotForm />}
      <p className="mt-8 border-t pt-4 text-sm text-muted-foreground"><Link href="/login" className="font-semibold text-primary underline">Back to sign in</Link></p>
    </div>
  );
}
