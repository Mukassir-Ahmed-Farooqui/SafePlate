"use client";
import { useState } from "react";
import { MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { publicEnv } from "@/lib/env";
import { authCallbackUrl } from "@/lib/auth/roles";
import { emailSchema } from "@/lib/validation";
import { useI18n } from "@/components/layout/providers";

/** Starts an email change. Supabase sends confirmation links to the old and the new address. */
export function ChangeEmailForm({ current }: { current: string | null }) {
  const { t } = useI18n();
  const c = t.acct;
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) return setError(parsed.error.issues[0].message);
    if (parsed.data === current?.toLowerCase()) return setError(c.sameEmail);
    setState("busy");
    setError(null);
    const { error } = await createBrowserSupabase().auth.updateUser(
      { email: parsed.data },
      { emailRedirectTo: authCallbackUrl(publicEnv.NEXT_PUBLIC_SITE_URL, "/account?email=changed") },
    );
    if (error) {
      setState("idle");
      return setError(error.code === "email_exists" ? c.emailExists : c.emailFail);
    }
    setState("sent");
  }

  if (state === "sent") {
    return <p role="status" className="border-s-4 border-success bg-success-soft p-3 text-sm">{c.emailSent}</p>;
  }
  return (
    <form onSubmit={submit} className="grid gap-2 sm:grid-cols-[1fr_auto] sm:items-end" noValidate>
      <div className="grid gap-2">
        <Label htmlFor="ce-email">{c.newEmail}</Label>
        <Input id="ce-email" type="email" autoComplete="email" maxLength={200} value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!error || undefined} />
      </div>
      <Button type="submit" variant="outline" disabled={state === "busy" || !email}><MailCheck aria-hidden />{state === "busy" ? t.auth.sending : c.changeEmail}</Button>
      {error && <p role="alert" className="text-sm text-danger sm:col-span-2">{error}</p>}
    </form>
  );
}
