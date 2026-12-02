"use client";
import { useCallback, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Turnstile } from "@/components/forms/turnstile";
import { PasswordInput } from "@/components/forms/password-input";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { publicEnv } from "@/lib/env";

/** Email + password sign-in. Errors never reveal whether an address has an account. */
export function PasswordForm({ next }: { next: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "busy">("idle");
  const [error, setError] = useState<string | null>(null);
  const onToken = useCallback((t: string | null) => setToken(t), []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("busy");
    setError(null);
    const { error } = await createBrowserSupabase().auth.signInWithPassword({
      email: email.trim(),
      password,
      options: { captchaToken: token ?? undefined },
    });
    if (!error) {
      router.replace(next);
      router.refresh();
      return;
    }
    setState("idle");
    setError(
      error.code === "email_not_confirmed"
        ? "Confirm your email address first: open the link we sent when you signed up."
        : "That email and password do not match an account, or sign-in is busy. Try again or reset your password.",
    );
  }

  return (
    <form onSubmit={submit} className="grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor="pw-email">Email</Label>
        <Input id="pw-email" type="email" autoComplete="email" required maxLength={200} value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <div className="grid gap-2">
        <div className="flex items-baseline justify-between">
          <Label htmlFor="pw-password">Password</Label>
          <Link href="/forgot-password" className="text-sm text-primary underline underline-offset-2">Forgot password?</Link>
        </div>
        <PasswordInput id="pw-password" autoComplete="current-password" value={password} onChange={setPassword} invalid={!!error} />
      </div>
      <Turnstile onToken={onToken} />
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <Button type="submit" disabled={state === "busy" || (!!publicEnv.NEXT_PUBLIC_TURNSTILE_SITE_KEY && !token)}>
        <LogIn aria-hidden />{state === "busy" ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
