"use client";
import { useI18n } from "@/components/layout/providers";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { postJson } from "@/components/forms/post-json";

export function DecisionButtons({ itemType, itemId, disabled }: { itemType: string; itemId: string; disabled?: boolean }) {
  const reviewOnly = itemType === "open_while_suspended";
  const { t } = useI18n();
  const router = useRouter();
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function decide(approve: boolean) {
    setBusy(true);
    const r = await postJson("/api/admin/moderate", { itemType, itemId, approve }, t.errors);
    setBusy(false);
    if (r.ok) router.refresh();
    else setMsg(r.message);
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      {reviewOnly ? (
        <Button size="sm" variant="outline" onClick={() => decide(true)} disabled={busy || disabled}><Check aria-hidden />{t.checkin.markReviewed}</Button>
      ) : (
        <>
          <Button size="sm" onClick={() => decide(true)} disabled={busy || disabled}><Check aria-hidden />Approve</Button>
          <Button size="sm" variant="outline" onClick={() => decide(false)} disabled={busy || disabled}><X aria-hidden />Reject</Button>
        </>
      )}
      {msg && <span role="alert" className="text-sm text-danger">{msg}</span>}
    </div>
  );
}

export function AppealDecision({ appealId, disabled }: { appealId: string; disabled?: boolean }) {
  const { t } = useI18n();
  const router = useRouter();
  const [resolution, setResolution] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  async function decide(uphold: boolean) {
    const r = await postJson("/api/admin/appeal", { appealId, uphold, resolution }, t.errors);
    if (r.ok) router.refresh();
    else setMsg(r.message);
  }
  return (
    <div className="grid gap-2">
      <Textarea aria-label="Reason for the decision (sent to the business)" placeholder="Reason for the decision (sent to the business)" value={resolution} onChange={(e) => setResolution(e.target.value)} className="min-h-20" />
      <div className="flex gap-2">
        <Button size="sm" onClick={() => decide(true)} disabled={disabled || resolution.length < 10}>Uphold (retract signal)</Button>
        <Button size="sm" variant="outline" onClick={() => decide(false)} disabled={disabled || resolution.length < 10}>Reject appeal</Button>
      </div>
      {msg && <p role="alert" className="text-sm text-danger">{msg}</p>}
    </div>
  );
}
