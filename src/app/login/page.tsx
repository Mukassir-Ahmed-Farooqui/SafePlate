import type { Metadata } from "next";
import { isDemoMode } from "@/lib/env";
import { safeNextPath } from "@/lib/auth/roles";
import Link from "next/link";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LoginForm } from "./login-form";
import { PasswordForm } from "./password-form";
import { getDict } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDict()).auth.signInTitle, robots: { index: false } };
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const [sp, t] = await Promise.all([searchParams, getDict()]);
  const a = t.auth;
  return (
    <div className="container max-w-md py-12">
      <h1 className="text-3xl font-bold">{a.signInTitle}</h1>
      <p className="mt-2 text-muted-foreground">{a.signInLead}</p>
      {sp.error && <p role="alert" className="mt-4 rounded border border-danger/40 bg-danger-soft px-3 py-2 text-sm text-danger">{a.linkInvalid}</p>}
      {isDemoMode ? (
        <p className="mt-6 border-s-4 border-warn ps-4">{a.signInOff}</p>
      ) : (
        <>
          <Tabs defaultValue="password" className="mt-6">
            <TabsList aria-label={a.methodAria}>
              <TabsTrigger value="password">{a.tabPassword}</TabsTrigger>
              <TabsTrigger value="link">{a.tabLink}</TabsTrigger>
            </TabsList>
            <TabsContent value="password"><PasswordForm next={safeNextPath(sp.next)} /></TabsContent>
            <TabsContent value="link"><LoginForm next={safeNextPath(sp.next)} /></TabsContent>
          </Tabs>
          <p className="mt-8 border-t pt-4 text-sm text-muted-foreground">
            {a.newHere} <Link href={`/signup${sp.next ? `?next=${encodeURIComponent(safeNextPath(sp.next))}` : ""}`} className="font-semibold text-primary underline">{a.createAccountLink}</Link>
          </p>
        </>
      )}
    </div>
  );
}
