"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { FileCheck2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { FieldHint, Label } from "@/components/ui/label";
import { useI18n } from "@/components/layout/providers";
import { postJson } from "@/components/forms/post-json";
import { uploadEvidence } from "@/components/forms/upload";

/** Owner upload of the authority's order revoking a licence suspension (reviewed by an inspector or admin). */
export function RevocationOrderForm({ signalId, disabled }: { signalId: string; disabled?: boolean }) {
  const { t } = useI18n();
  const r = t.reopen;
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const file = fd.get("order") as File | null;
    if (!file?.size) return setMsg({ ok: false, text: r.attach });
    setBusy(true);
    try {
      const proofPath = await uploadEvidence(file, "corrective", t.errors);
      const res = await postJson("/api/owner/revocation-order", { signalId, description: String(fd.get("description") ?? ""), proofPath }, t.errors);
      setMsg(res.ok ? { ok: true, text: r.sent } : { ok: false, text: res.message });
      if (res.ok) router.refresh();
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : t.errors.request_failed });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-3 border-t bg-muted/30 p-4">
      <h3 className="flex items-center gap-2 font-semibold"><FileCheck2 className="size-4" aria-hidden />{r.ownerTitle}</h3>
      <p className="max-w-prose text-sm text-muted-foreground">{r.ownerLead}</p>
      <div className="grid gap-1">
        <Label htmlFor={`ro-desc-${signalId}`}>{r.descLabel}</Label>
        <Textarea id={`ro-desc-${signalId}`} name="description" required minLength={10} maxLength={1500} className="min-h-20" aria-describedby={`ro-desc-h-${signalId}`} />
        <FieldHint id={`ro-desc-h-${signalId}`}>{r.descHint}</FieldHint>
      </div>
      <div className="grid gap-1">
        <Label htmlFor={`ro-file-${signalId}`}>{r.fileLabel}</Label>
        <Input id={`ro-file-${signalId}`} name="order" type="file" accept="application/pdf,image/jpeg,image/png,image/webp" required />
      </div>
      <div><Button type="submit" disabled={busy || disabled}>{busy ? r.submitting : r.submit}</Button></div>
      {msg && <p role={msg.ok ? "status" : "alert"} className={msg.ok ? "text-sm text-success" : "text-sm text-danger"}>{msg.text}</p>}
    </form>
  );
}
