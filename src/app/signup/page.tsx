import type { Metadata } from "next";
import Link from "next/link";
import { isDemoMode } from "@/lib/env";
import { safeNextPath } from "@/lib/auth/roles";
import { SignupForm } from "./signup-form";
import { getDict } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDict()).auth.signUpTitle, robots: { index: false } };
}

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const [sp, t] = await Promise.all([searchParams, getDict()]);
  const a = t.auth;
  return (
    <div className="container max-w-md py-12">
      <h1 className="text-3xl font-bold">{a.signUpTitle}</h1>
      <p className="mt-2 text-muted-foreground">{a.signUpLead}</p>
      {isDemoMode ? (
        <p className="mt-6 border-s-4 border-warn ps-4">{a.accountsOff}</p>
      ) : (
        <SignupForm next={safeNextPath(sp.next ?? "/account")} />
      )}
      <p className="mt-8 border-t pt-4 text-sm text-muted-foreground">
        {a.haveAccount} <Link href="/login" className="font-semibold text-primary underline">{t.signIn}</Link>
      </p>
    </div>
  );
}
