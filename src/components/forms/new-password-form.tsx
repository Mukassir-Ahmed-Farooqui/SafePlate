"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/forms/password-input";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { passwordSchema } from "@/lib/validation";
import { useI18n } from "@/components/layout/providers";

/** Sets a new password for the signed-in user (recovery flow and the account page). */
export function NewPasswordForm({ done }: { done: string }) {
  const router = useRouter();
  const { t } = useI18n();
  const a = t.auth;
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [state, setState] = useState<"idle" | "busy">("idle");
  const [error, setError] = useState<string | null>(null);
  const parsed = passwordSchema.safeParse(password);
  const issue = password && !parsed.success ? parsed.error.issues[0].message : confirm && confirm !== password ? a.pwMismatch : null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!parsed.success || confirm !== password) return;
    setState("busy");
    setError(null);
    const { error } = await createBrowserSupabase().auth.updateUser({ password });
    setState("idle");
    if (error) {
      return setError(
        error.code === "same_password" ? a.errSame
        : error.code === "weak_password" ? a.errWeakPw
        : error.code === "reauthentication_needed" ? a.errReauth
        : a.errChange,
      );
    }
    router.replace(done);
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="grid gap-4" noValidate>
      <div className="grid gap-2">
        <Label htmlFor="np-password">{a.newPassword}</Label>
        <PasswordInput id="np-password" autoComplete="new-password" value={password} onChange={setPassword} describedBy="np-help" invalid={!!issue} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="np-confirm">{a.repeatPassword}</Label>
        <PasswordInput id="np-confirm" autoComplete="new-password" value={confirm} onChange={setConfirm} describedBy="np-help" invalid={!!issue} />
        <p id="np-help" aria-live="polite" className={`text-sm ${issue ? "text-danger" : "text-muted-foreground"}`}>
          {issue ?? a.pwHelp}
        </p>
      </div>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <Button type="submit" disabled={state === "busy" || !parsed.success || confirm !== password}>
        <KeyRound aria-hidden />{state === "busy" ? a.saving : a.saveNewPassword}
      </Button>
    </form>
  );
}
