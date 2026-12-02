"use client";
import { useCallback, useState } from "react";
import { Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Turnstile } from "@/components/forms/turnstile";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { publicEnv } from "@/lib/env";
import { authCallbackUrl } from "@/lib/auth/roles";

export function ForgotForm() {
  const [email, setEmail] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "busy" | "sent" | "error">("idle");
  const onToken = useCallback((t: string | null) => setToken(t), []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("busy");
    const { error } = await createBrowserSupabase().auth.resetPasswordForEmail(email.trim(), {
      redirectTo: authCallbackUrl(publicEnv.NEXT_PUBLIC_SITE_URL, "/auth/reset"),
      captchaToken: token ?? undefined,
    });
    // Same answer whether or not the address has an account; only a send failure is reported.
    setState(error && error.status !== 400 ? "error" : "sent");
  }

  if (state === "sent") {
    return <p role="status" className="mt-6 border-l-4 border-success bg-success-soft p-4">If that address has an account, a reset link is on its way. Open it on this device and browser.</p>;
  }
  return (
    <form onSubmit={submit} className="mt-6 grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor="fp-email">Email</Label>
        <Input id="fp-email" type="email" autoComplete="email" required maxLength={200} value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <Turnstile onToken={onToken} />
      {state === "error" && <p role="alert" className="text-sm text-danger">Could not send the link right now. Wait a few minutes and try again.</p>}
      <Button type="submit" disabled={state === "busy" || (!!publicEnv.NEXT_PUBLIC_TURNSTILE_SITE_KEY && !token)}>
        <Mail aria-hidden />{state === "busy" ? "Sending…" : "Email me a reset link"}
      </Button>
    </form>
  );
}
