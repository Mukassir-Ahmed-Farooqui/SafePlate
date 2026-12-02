"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/forms/password-input";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { passwordSchema } from "@/lib/validation";

/** Sets a new password for the signed-in user (recovery flow and the account page). */
export function NewPasswordForm({ done }: { done: string }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [state, setState] = useState<"idle" | "busy">("idle");
  const [error, setError] = useState<string | null>(null);
  const parsed = passwordSchema.safeParse(password);
  const issue = password && !parsed.success ? parsed.error.issues[0].message : confirm && confirm !== password ? "The passwords do not match" : null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!parsed.success || confirm !== password) return;
    setState("busy");
    setError(null);
    const { error } = await createBrowserSupabase().auth.updateUser({ password });
    setState("idle");
    if (error) {
      return setError(
        error.code === "same_password" ? "Choose a password you have not used for this account."
        : error.code === "weak_password" ? "That password is too weak or appears in known breaches."
        : error.code === "reauthentication_needed" ? "For safety, sign in again before changing your password."
        : "Could not change the password right now.",
      );
    }
    router.replace(done);
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="grid gap-4" noValidate>
      <div className="grid gap-2">
        <Label htmlFor="np-password">New password</Label>
        <PasswordInput id="np-password" autoComplete="new-password" value={password} onChange={setPassword} describedBy="np-help" invalid={!!issue} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="np-confirm">Repeat new password</Label>
        <PasswordInput id="np-confirm" autoComplete="new-password" value={confirm} onChange={setConfirm} describedBy="np-help" invalid={!!issue} />
        <p id="np-help" aria-live="polite" className={`text-sm ${issue ? "text-danger" : "text-muted-foreground"}`}>
          {issue ?? "At least 8 characters with letters and numbers, or a 15+ character passphrase."}
        </p>
      </div>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <Button type="submit" disabled={state === "busy" || !parsed.success || confirm !== password}>
        <KeyRound aria-hidden />{state === "busy" ? "Saving…" : "Save new password"}
      </Button>
    </form>
  );
}
