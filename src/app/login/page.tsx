import type { Metadata } from "next";
import { isDemoMode } from "@/lib/env";
import { safeNextPath } from "@/lib/auth/roles";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const sp = await searchParams;
  return (
    <div className="container max-w-md py-12">
      <h1 className="text-3xl font-bold">Sign in</h1>
      <p className="mt-2 text-muted-foreground">We email you a one-time sign-in link. No password to remember or leak.</p>
      {sp.error && <p role="alert" className="mt-4 rounded border border-danger/40 bg-danger-soft px-3 py-2 text-sm text-danger">That sign-in link is invalid or has expired. Request a new one.</p>}
      {isDemoMode ? (
        <p className="mt-6 border-l-4 border-warn pl-4">Sign-in is off in demo mode. Connect Supabase to enable accounts.</p>
      ) : (
        <LoginForm next={safeNextPath(sp.next)} />
      )}
    </div>
  );
}
