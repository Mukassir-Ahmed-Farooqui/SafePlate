import type { Metadata } from "next";
import { isDemoMode } from "@/lib/env";
import { safeNextPath } from "@/lib/auth/roles";
import Link from "next/link";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LoginForm } from "./login-form";
import { PasswordForm } from "./password-form";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const sp = await searchParams;
  return (
    <div className="container max-w-md py-12">
      <h1 className="text-3xl font-bold">Sign in</h1>
      <p className="mt-2 text-muted-foreground">Use your password, or get a one-time sign-in link by email.</p>
      {sp.error && <p role="alert" className="mt-4 rounded border border-danger/40 bg-danger-soft px-3 py-2 text-sm text-danger">That sign-in link is invalid or has expired. Request a new one.</p>}
      {isDemoMode ? (
        <p className="mt-6 border-l-4 border-warn pl-4">Sign-in is off in demo mode. Connect Supabase to enable accounts.</p>
      ) : (
        <>
          <Tabs defaultValue="password" className="mt-6">
            <TabsList aria-label="Sign-in method">
              <TabsTrigger value="password">Password</TabsTrigger>
              <TabsTrigger value="link">Email link</TabsTrigger>
            </TabsList>
            <TabsContent value="password"><PasswordForm next={safeNextPath(sp.next)} /></TabsContent>
            <TabsContent value="link"><LoginForm next={safeNextPath(sp.next)} /></TabsContent>
          </Tabs>
          <p className="mt-8 border-t pt-4 text-sm text-muted-foreground">
            New to SafePlate? <Link href={`/signup${sp.next ? `?next=${encodeURIComponent(safeNextPath(sp.next))}` : ""}`} className="font-semibold text-primary underline">Create an account</Link>
          </p>
        </>
      )}
    </div>
  );
}
