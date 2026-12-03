"use client";
import { useI18n } from "@/components/layout/providers";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldHint, Label } from "@/components/ui/label";
import { postJson } from "@/components/forms/post-json";
import { uploadEvidence } from "@/components/forms/upload";

export function ClaimForm({ options, initialSlug, disabled }: { options: { id: string; slug: string; label: string }[]; initialSlug?: string; disabled?: boolean }) {
  const { t } = useI18n();
  const o = t.owner;
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const initial = options.find((o) => o.slug === initialSlug)?.id ?? "";

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const file = fd.get("evidence") as File | null;
    setBusy(true);
    try {
      if (!file?.size) throw new Error(o.attachLicence);
      const evidencePath = await uploadEvidence(file, "claim", t.errors);
      const r = await postJson("/api/owner/claim", { restaurantId: fd.get("restaurant"), fssaiLicence: String(fd.get("licence") ?? "").replace(/\s/g, ""), evidencePath }, t.errors);
      setMsg(r.ok ? { ok: true, text: o.claimSent } : { ok: false, text: r.message });
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : o.failed });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid max-w-xl gap-4">
      <div className="grid gap-2">
        <Label htmlFor="claim-r">{o.restaurant}</Label>
        <select id="claim-r" name="restaurant" required defaultValue={initial} className="min-h-11 rounded border border-input bg-surface px-3">
          <option value="" disabled>{o.chooseRestaurant}</option>
          {options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
        </select>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="claim-l">{o.licenceNumber}</Label>
        <Input id="claim-l" name="licence" inputMode="numeric" pattern="[0-9 ]{14,20}" required placeholder={o.licencePlaceholder} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="claim-e">{o.certificate}</Label>
        <Input id="claim-e" name="evidence" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" required />
        <FieldHint>{o.certificateHint}</FieldHint>
      </div>
      <Button type="submit" disabled={busy || disabled}>{busy ? o.submitting : o.submitClaim}</Button>
      {msg && <p role="status" className={msg.ok ? "text-sm text-success" : "text-sm text-danger"}>{msg.text}</p>}
    </form>
  );
}
