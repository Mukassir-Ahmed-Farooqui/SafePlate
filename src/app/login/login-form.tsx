"use client";
import { useCallback, useState } from "react";
import { Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Turnstile } from "@/components/forms/turnstile";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { publicEnv } from "@/lib/env";

export function LoginForm({ next }: { next: string }) {
  const [email, setEmail] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "busy" | "sent" | "error">("idle");
  const onToken = useCallback((t: string | null) => setToken(t), []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("busy");
    const redirect = new URL("/auth/callback", window.location.origin);
    redirect.searchParams.set("next", next);
    const { error } = await createBrowserSupabase().auth.signInWithOtp({
      email: email.trim(),
      // Supabase verifies the Turnstile token server-side when CAPTCHA protection is enabled in the dashboard.
      options: { emailRedirectTo: redirect.toString(), captchaToken: token ?? undefined, shouldCreateUser: true },
    });
    // Same message whether or not the address has an account (no user enumeration).
    setState(error ? "error" : "sent");
  }

  if (state === "sent") {
    return <p role="status" className="mt-6 border-l-4 border-success bg-success-soft p-4">If that address can sign in, a link is on its way. It expires in one hour.</p>;
  }
  return (
    <form onSubmit={submit} className="mt-6 grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor="email">Email</Label>
        <Input id="email" type="email" autoComplete="email" required maxLength={200} value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <Turnstile onToken={onToken} />
      {state === "error" && <p role="alert" className="text-sm text-danger">Could not send the link right now. Wait a minute and try again.</p>}
      <Button type="submit" disabled={state === "busy" || (!!publicEnv.NEXT_PUBLIC_TURNSTILE_SITE_KEY && !token)}>
        <Mail aria-hidden />{state === "busy" ? "Sending…" : "Email me a sign-in link"}
      </Button>
    </form>
  );
}
