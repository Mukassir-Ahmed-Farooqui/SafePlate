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
    setMsg(r.ok ? { ok: true, text: "Request received. We'll reply by email within 72 hours." } : { ok: false, text: r.message });
  }
  return (
    <form onSubmit={submit} className="mt-8 grid gap-4">
      <div className="grid gap-2"><Label htmlFor="t-name">Your name</Label><Input id="t-name" name="name" required maxLength={120} autoComplete="name" /></div>
      <div className="grid gap-2"><Label htmlFor="t-email">Email</Label><Input id="t-email" name="email" type="email" required maxLength={200} autoComplete="email" /></div>
      <div className="grid gap-2">
        <Label htmlFor="t-rel">You are</Label>
        <select id="t-rel" name="relationship" required className="min-h-11 rounded border border-input bg-surface px-3">
          <option value="data_principal">A person named or shown in the content</option>
          <option value="business_owner">The business owner or manager</option>
          <option value="legal_representative">A legal representative</option>
          <option value="other">Other</option>
        </select>
      </div>
      <div className="grid gap-2"><Label htmlFor="t-url">Page or item</Label><Input id="t-url" name="targetUrl" required maxLength={500} placeholder="/r/restaurant-name" /></div>
      <div className="grid gap-2"><Label htmlFor="t-reason">What is wrong and what should change?</Label><Textarea id="t-reason" name="reason" required minLength={20} maxLength={4000} /></div>
      <Turnstile onToken={onToken} />
      {msg && <p role="status" className={msg.ok ? "text-success" : "text-danger"}>{msg.text}</p>}
      <div><Button type="submit" disabled={busy}>{busy ? "Sending…" : "Send request"}</Button></div>
    </form>
  );
}
