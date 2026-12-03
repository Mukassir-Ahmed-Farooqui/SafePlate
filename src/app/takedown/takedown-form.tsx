"use client";
import { useI18n } from "@/components/layout/providers";
import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Turnstile } from "@/components/forms/turnstile";
import { postJson } from "@/components/forms/post-json";

export function TakedownForm() {
  const { t } = useI18n();
  const p = t.takedownPage;
  const [token, setToken] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const onToken = useCallback((t: string | null) => setToken(t), []);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setBusy(true);
    const r = await postJson("/api/takedown", {
      name: fd.get("name"), email: fd.get("email"), relationship: fd.get("relationship"), targetUrl: fd.get("targetUrl"), reason: fd.get("reason"), turnstileToken: token ?? undefined,
    }, t.errors);
    setBusy(false);
    setMsg(r.ok ? { ok: true, text: p.received } : { ok: false, text: r.message });
  }
  return (
    <form onSubmit={submit} className="mt-8 grid gap-4">
      <div className="grid gap-2"><Label htmlFor="t-name">{p.name}</Label><Input id="t-name" name="name" required maxLength={120} autoComplete="name" /></div>
      <div className="grid gap-2"><Label htmlFor="t-email">{p.email}</Label><Input id="t-email" name="email" type="email" required maxLength={200} autoComplete="email" /></div>
      <div className="grid gap-2">
        <Label htmlFor="t-rel">{p.youAre}</Label>
        <select id="t-rel" name="relationship" required className="min-h-11 rounded border border-input bg-surface px-3">
          {(["data_principal", "business_owner", "legal_representative", "other"] as const).map((v) => <option key={v} value={v}>{p.rel[v]}</option>)}
        </select>
      </div>
      <div className="grid gap-2"><Label htmlFor="t-url">{p.page}</Label><Input id="t-url" name="targetUrl" required maxLength={500} placeholder="/r/restaurant-name" /></div>
      <div className="grid gap-2"><Label htmlFor="t-reason">{p.reason}</Label><Textarea id="t-reason" name="reason" required minLength={20} maxLength={4000} /></div>
      <Turnstile onToken={onToken} />
      {msg && <p role="status" className={msg.ok ? "text-success" : "text-danger"}>{msg.text}</p>}
      <div><Button type="submit" disabled={busy}>{busy ? p.sending : p.send}</Button></div>
    </form>
  );
}
