import type { Metadata } from "next";
import Link from "next/link";
import { isDemoMode } from "@/lib/env";
import { ForgotForm } from "./forgot-form";
import { getDict } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDict()).auth.forgotTitle, robots: { index: false } };
}

export default async function ForgotPasswordPage() {
  const a = (await getDict()).auth;
  return (
    <div className="container max-w-md py-12">
      <h1 className="text-3xl font-bold">{a.forgotTitle}</h1>
      <p className="mt-2 text-muted-foreground">{a.forgotLead}</p>
      {isDemoMode ? <p className="mt-6 border-s-4 border-warn ps-4">{a.forgotOff}</p> : <ForgotForm />}
      <p className="mt-8 border-t pt-4 text-sm text-muted-foreground"><Link href="/login" className="font-semibold text-primary underline">{a.backToSignIn}</Link></p>
    </div>
  );
}
