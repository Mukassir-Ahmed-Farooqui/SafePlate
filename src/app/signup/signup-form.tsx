"use client";
import { useCallback, useState } from "react";
import { UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Turnstile } from "@/components/forms/turnstile";
import { PasswordInput } from "@/components/forms/password-input";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { publicEnv } from "@/lib/env";
import { authCallbackUrl } from "@/lib/auth/roles";
import { credentialsSchema } from "@/lib/validation";

export function SignupForm({ next }: { next: string }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "busy" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);
  const onToken = useCallback((t: string | null) => setToken(t), []);
  const parsed = credentialsSchema.safeParse({ email, password });
  const pwIssue = password && !parsed.success ? parsed.error.issues.find((i) => i.path[0] === "password")?.message : undefined;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!parsed.success) return setError(parsed.error.issues[0].message);
    setState("busy");
    setError(null);
    const { error } = await createBrowserSupabase().auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: { emailRedirectTo: authCallbackUrl(publicEnv.NEXT_PUBLIC_SITE_URL, next), captchaToken: token ?? undefined },
    });
    // An address that already has an account gets the same "check your inbox" answer (no user enumeration).
    if (error && error.code !== "user_already_exists") {
      setState("idle");
      return setError(
        error.code === "weak_password" ? "That password is too weak or appears in known breaches. Choose another."
        : error.code === "over_email_send_rate_limit" ? "Too many emails were sent recently. Try again in an hour."
        : "Could not create the account right now. Wait a minute and try again.",
      );
    }
    setState("sent");
  }

  if (state === "sent") {
    return (
      <p role="status" className="mt-6 border-l-4 border-success bg-success-soft p-4">
        Check your inbox: we sent a link to confirm {parsed.success ? parsed.data.email : "your address"}. You can sign in once it is confirmed.
      </p>
    );
  }
  return (
    <form onSubmit={submit} className="mt-6 grid gap-4" noValidate>
      <div className="grid gap-2">
        <Label htmlFor="su-email">Email</Label>
        <Input id="su-email" type="email" autoComplete="email" required maxLength={200} value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="su-password">Password</Label>
        <PasswordInput id="su-password" autoComplete="new-password" value={password} onChange={setPassword} describedBy="su-password-help" invalid={!!pwIssue} />
        <p id="su-password-help" className={`text-sm ${pwIssue ? "text-danger" : "text-muted-foreground"}`} aria-live="polite">
          {pwIssue ?? "At least 8 characters with letters and numbers, or a 15+ character passphrase."}
        </p>
      </div>
      <Turnstile onToken={onToken} />
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <Button type="submit" disabled={state === "busy" || !parsed.success || (!!publicEnv.NEXT_PUBLIC_TURNSTILE_SITE_KEY && !token)}>
        <UserPlus aria-hidden />{state === "busy" ? "Creating…" : "Create account"}
      </Button>
    </form>
  );
}
