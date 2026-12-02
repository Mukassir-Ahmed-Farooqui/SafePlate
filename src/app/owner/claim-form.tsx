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
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const initial = options.find((o) => o.slug === initialSlug)?.id ?? "";

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const file = fd.get("evidence") as File | null;
    setBusy(true);
    try {
      if (!file?.size) throw new Error("Attach your FSSAI licence certificate.");
      const evidencePath = await uploadEvidence(file, "claim", t.errors);
      const r = await postJson("/api/owner/claim", { restaurantId: fd.get("restaurant"), fssaiLicence: String(fd.get("licence") ?? "").replace(/\s/g, ""), evidencePath }, t.errors);
      setMsg(r.ok ? { ok: true, text: "Claim received. A moderator checks it against the FoSCoS register, usually within 3 days." } : { ok: false, text: r.message });
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : "Failed." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid max-w-xl gap-4">
      <div className="grid gap-2">
        <Label htmlFor="claim-r">Restaurant</Label>
        <select id="claim-r" name="restaurant" required defaultValue={initial} className="min-h-11 rounded border border-input bg-surface px-3">
          <option value="" disabled>Choose your restaurant</option>
          {options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
        </select>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="claim-l">FSSAI licence number</Label>
        <Input id="claim-l" name="licence" inputMode="numeric" pattern="[0-9 ]{14,20}" required placeholder="14 digits" />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="claim-e">Licence certificate (photo or PDF)</Label>
        <Input id="claim-e" name="evidence" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" required />
        <FieldHint>Licence numbers are displayed at premises, so the number alone doesn&apos;t prove ownership. We check the certificate against FoSCoS before approving.</FieldHint>
      </div>
      <Button type="submit" disabled={busy || disabled}>{busy ? "Submitting…" : "Submit claim"}</Button>
      {msg && <p role="status" className={msg.ok ? "text-sm text-success" : "text-sm text-danger"}>{msg.text}</p>}
    </form>
  );
}
