"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/components/layout/providers";
import { postJson } from "@/components/forms/post-json";

/** Inspector/admin decision on an owner's suspension-revocation order. Approval needs the official source. */
export function RevocationDecision({ actionId, disabled }: { actionId: string; disabled?: boolean }) {
  const { t } = useI18n();
  const router = useRouter();
  const [sourceUrl, setSourceUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const id = `rev-src-${actionId}`;
  async function decide(approve: boolean) {
    setBusy(true);
    const r = await postJson("/api/staff/revocation-order", { actionId, approve, ...(approve ? { sourceUrl: sourceUrl.trim() } : {}) }, t.errors);
    setBusy(false);
    if (r.ok) router.refresh();
    else setMsg(r.message);
  }
  return (
    <div className="grid max-w-xl gap-2">
      <Label htmlFor={id}>{t.reopen.sourceLabel}</Label>
      <Input id={id} type="url" inputMode="url" placeholder="https://" maxLength={500} value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} />
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={() => decide(true)} disabled={busy || disabled || !/^https:\/\/\S{4,}$/.test(sourceUrl.trim())}><Check aria-hidden />{t.reopen.approve}</Button>
        <Button size="sm" variant="outline" onClick={() => decide(false)} disabled={busy || disabled}><X aria-hidden />{t.reopen.reject}</Button>
      </div>
      {msg && <p role="alert" className="text-sm text-danger">{msg}</p>}
    </div>
  );
}
