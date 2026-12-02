import type { Metadata } from "next";
import Link from "next/link";
import { isDemoMode } from "@/lib/env";
import { safeNextPath } from "@/lib/auth/roles";
import { SignupForm } from "./signup-form";

export const metadata: Metadata = { title: "Create an account", robots: { index: false } };

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const sp = await searchParams;
  return (
    <div className="container max-w-md py-12">
      <h1 className="text-3xl font-bold">Create an account</h1>
      <p className="mt-2 text-muted-foreground">Follow places, send evidence-backed reports and reply as a business. Your name is never shown unless you choose.</p>
      {isDemoMode ? (
        <p className="mt-6 border-l-4 border-warn pl-4">Accounts are off in demo mode. Connect Supabase to enable them.</p>
      ) : (
        <SignupForm next={safeNextPath(sp.next ?? "/account")} />
      )}
      <p className="mt-8 border-t pt-4 text-sm text-muted-foreground">
        Already have an account? <Link href="/login" className="font-semibold text-primary underline">Sign in</Link>
      </p>
    </div>
  );
}
