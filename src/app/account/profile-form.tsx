"use client";
import { useI18n } from "@/components/layout/providers";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { postJson } from "@/components/forms/post-json";
import { LOCALE_NAMES, LOCALES, type Locale } from "@/lib/i18n/dictionaries";

const selectClass = "flex min-h-11 w-full rounded border border-input bg-surface px-3 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function ProfileForm({ initial, areas }: {
  initial: { displayName: string; homeAreaId: string; preferredLocale: Locale | "" };
  areas: { id: string; name: string }[];
}) {
  const { t } = useI18n();
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const r = await postJson("/api/account/profile", {
      displayName: v.displayName.trim() || null,
      homeAreaId: v.homeAreaId || null,
      preferredLocale: v.preferredLocale || null,
    }, t.errors);
    setBusy(false);
    setMsg(r.ok ? { ok: true, text: "Saved." } : { ok: false, text: r.message });
    if (r.ok) router.refresh();
  }

  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      <div className="grid gap-2 sm:col-span-2">
        <Label htmlFor="pf-name">Display name</Label>
        <Input id="pf-name" maxLength={60} autoComplete="nickname" value={v.displayName} onChange={(e) => setV({ ...v, displayName: e.target.value })} aria-describedby="pf-name-help" />
        <p id="pf-name-help" className="text-sm text-muted-foreground">Shown on a report only when you choose to show your name.</p>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="pf-area">Home area</Label>
        <select id="pf-area" className={selectClass} value={v.homeAreaId} onChange={(e) => setV({ ...v, homeAreaId: e.target.value })}>
          <option value="">Not set</option>
          {areas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="pf-locale">Preferred language</Label>
        <select id="pf-locale" className={selectClass} value={v.preferredLocale} onChange={(e) => setV({ ...v, preferredLocale: e.target.value as Locale | "" })}>
          <option value="">Not set</option>
          {LOCALES.map((l) => <option key={l} value={l} lang={l}>{LOCALE_NAMES[l]}</option>)}
        </select>
      </div>
      <div className="flex items-center gap-3 sm:col-span-2">
        <Button type="submit" disabled={busy}><Save aria-hidden />{busy ? "Saving…" : "Save profile"}</Button>
        {msg && <p role={msg.ok ? "status" : "alert"} className={`text-sm ${msg.ok ? "text-success" : "text-danger"}`}>{msg.text}</p>}
      </div>
    </form>
  );
}
