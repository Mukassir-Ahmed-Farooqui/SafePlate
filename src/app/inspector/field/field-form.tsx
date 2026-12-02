"use client";
import { useI18n } from "@/components/layout/providers";
import { useState } from "react";
import { LocateFixed, Plus, Save, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { postJson } from "@/components/forms/post-json";

const FINDINGS = [
  ["pests", "Pest / rodent infestation"], ["rotten", "Rotten or spoiled food"], ["expired", "Expired food"],
  ["dirty_storage", "Unhygienic storage / kitchen"], ["no_licence", "No valid FSSAI licence"], ["records", "Missing records"], ["other", "Other"],
] as const;

export function FieldForm({ options, demo }: { options: { id: string; label: string }[]; demo: boolean }) {
  const { t } = useI18n();
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const [findings, setFindings] = useState<{ category: string; note: string }[]>([]);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (demo) return setMsg({ ok: false, text: "Demo mode: inspections are not stored." });
    const fd = new FormData(e.currentTarget);
    const score = String(fd.get("score") ?? "");
    setBusy(true);
    const r = await postJson("/api/inspector/inspections", {
      restaurantId: fd.get("restaurant"),
      inspectedOn: fd.get("date"),
      hygieneScorePct: score === "" ? undefined : Number(score),
      findings: findings.filter((f) => f.note.trim().length >= 3),
      verifyCorrectiveIds: [],
      notes: String(fd.get("notes") ?? "") || undefined,
      lat: coords?.lat,
      lng: coords?.lng,
    }, t.errors);
    setBusy(false);
    setMsg(r.ok ? { ok: true, text: "Inspection saved and published as Verified." } : { ok: false, text: r.message });
    if (r.ok) setFindings([]);
  }

  return (
    <form onSubmit={submit} className="mt-6 grid gap-5">
      <div className="grid gap-2">
        <Label htmlFor="f-r">Establishment</Label>
        <select id="f-r" name="restaurant" required defaultValue="" className="min-h-12 rounded border border-input bg-surface px-3 text-base">
          <option value="" disabled>Choose</option>
          {options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
        </select>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="grid gap-2"><Label htmlFor="f-d">Date</Label><Input id="f-d" name="date" type="date" required defaultValue={today} max={today} /></div>
        <div className="grid gap-2"><Label htmlFor="f-s">Hygiene score %</Label><Input id="f-s" name="score" type="number" inputMode="numeric" min={0} max={100} /></div>
      </div>
      <fieldset className="grid gap-3">
        <legend className="text-sm font-medium">Findings</legend>
        {findings.map((f, i) => (
          <div key={i} className="grid gap-2 rounded border bg-surface p-3">
            <div className="flex gap-2">
              <select aria-label={`Finding ${i + 1} type`} value={f.category} onChange={(e) => setFindings((x) => x.map((y, j) => (j === i ? { ...y, category: e.target.value } : y)))} className="min-h-11 flex-1 rounded border border-input bg-surface px-3">
                {FINDINGS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
              <Button type="button" variant="ghost" size="icon" aria-label={`Remove finding ${i + 1}`} onClick={() => setFindings((x) => x.filter((_, j) => j !== i))}><Trash2 aria-hidden /></Button>
            </div>
            <Textarea aria-label={`Finding ${i + 1} note`} className="min-h-20" maxLength={500} placeholder="What exactly was observed" value={f.note} onChange={(e) => setFindings((x) => x.map((y, j) => (j === i ? { ...y, note: e.target.value } : y)))} />
          </div>
        ))}
        <Button type="button" variant="outline" onClick={() => setFindings((x) => [...x, { category: "pests", note: "" }])} disabled={findings.length >= 20}><Plus aria-hidden />Add finding</Button>
      </fieldset>
      <div className="grid gap-2"><Label htmlFor="f-n">Internal notes (not published)</Label><Textarea id="f-n" name="notes" maxLength={2000} className="min-h-20" /></div>
      <div className="flex items-center gap-3">
        <Button type="button" variant="outline" onClick={() => navigator.geolocation?.getCurrentPosition((p) => setCoords({ lat: +p.coords.latitude.toFixed(5), lng: +p.coords.longitude.toFixed(5) }))}>
          <LocateFixed aria-hidden />{coords ? "Location captured" : "Capture location"}
        </Button>
        <span className="text-sm text-muted-foreground" aria-live="polite">{coords ? `${coords.lat}, ${coords.lng}` : ""}</span>
      </div>
      {msg && <p role="status" className={msg.ok ? "text-success" : "text-danger"}>{msg.text}</p>}
      <Button type="submit" size="lg" disabled={busy}><Save aria-hidden />{busy ? "Saving…" : "Save inspection"}</Button>
    </form>
  );
}
