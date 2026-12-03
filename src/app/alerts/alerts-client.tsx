"use client";
import { useI18n } from "@/components/layout/providers";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { postJson } from "@/components/forms/post-json";
import { fmt } from "@/lib/i18n/format";

export function FollowList({ follows }: { follows: { id: string; restaurant: { name: string; slug: string } | null; area: string | null; channel: string }[] }) {
  const router = useRouter();
  const { t } = useI18n();
  async function remove(id: string) {
    await fetch("/api/follows", { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ id }) });
    router.refresh();
  }
  return (
    <ul>
      {follows.map((f) => (
        <li key={f.id} className="flex items-center justify-between border-b py-2">
          <span>{f.restaurant ? <Link className="underline" href={`/r/${f.restaurant.slug}`}>{f.restaurant.name}</Link> : fmt(t.alertsPage.localityLine, { area: f.area ?? "" })} <span className="text-sm text-muted-foreground">{fmt(t.acct.byChannel, { channel: f.channel })}</span></span>
          <Button variant="ghost" size="icon" aria-label={t.alertsPage.stopFollowing} onClick={() => remove(f.id)}><Trash2 aria-hidden /></Button>
        </li>
      ))}
    </ul>
  );
}

export function AreaFollow({ areas, disabled }: { areas: { id: string; name: string }[]; disabled?: boolean }) {
  const { t } = useI18n();
  const router = useRouter();
  const [areaId, setAreaId] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <div className="flex flex-wrap gap-2">
      <label htmlFor="area-follow" className="sr-only">{t.alertsPage.locality}</label>
      <select id="area-follow" value={areaId} onChange={(e) => setAreaId(e.target.value)} className="min-h-11 rounded border border-input bg-surface px-3">
        <option value="">{t.alertsPage.chooseLocality}</option>
        {areas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
      </select>
      <Button disabled={!areaId || disabled} onClick={async () => { const r = await postJson("/api/follows", { areaId }, t.errors); setMsg(r.ok ? t.alertsPage.following : r.message); if (r.ok) router.refresh(); }}>{t.follow}</Button>
      {msg && <p role="status" className="w-full text-sm">{msg}</p>}
    </div>
  );
}

export function TelegramLink({ disabled }: { disabled?: boolean }) {
  const { t } = useI18n();
  const [code, setCode] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <div className="space-y-2">
      <Button variant="outline" disabled={disabled} onClick={async () => { const r = await postJson("/api/telegram/link-code", {}, t.errors); if (r.ok) setCode(String(r.data.code)); else setMsg(r.message); }}>{t.alertsPage.getCode}</Button>
      {code && <p>{t.alertsPage.codeHelp.split("{cmd}")[0]}<code className="rounded bg-muted px-1">/start {code}</code>{t.alertsPage.codeHelp.split("{cmd}")[1]}</p>}
      {msg && <p role="alert" className="text-sm text-danger">{msg}</p>}
    </div>
  );
}

