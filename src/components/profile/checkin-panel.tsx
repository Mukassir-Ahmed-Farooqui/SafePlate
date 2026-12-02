"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DoorClosed, DoorOpen, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldHint, Label } from "@/components/ui/label";
import { useI18n } from "@/components/layout/providers";
import { postJson } from "@/components/forms/post-json";
import { uploadEvidence } from "@/components/forms/upload";
import { checkinLines, checkinRadius } from "@/lib/signals/checkins";
import { fmt } from "@/lib/i18n/format";
import type { CheckinSummary } from "@/lib/data/models";

type Access = "ready" | "signed_out" | "unconfirmed" | "demo";
type Status = { kind: "idle" } | { kind: "busy"; text: string } | { kind: "done" } | { kind: "error"; text: string };

function position(): Promise<{ lat: number; lng: number }> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error("unavailable"));
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6) }),
      reject,
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 60_000 },
    );
  });
}

/** "Is it open?": aggregate counts for everyone, Open/Closed buttons for signed-in users at the outlet. */
export function CheckinPanel({ restaurantId, slug, precision, summary, access }: {
  restaurantId: string; slug: string; precision: "exact" | "locality"; summary: CheckinSummary | null; access: Access;
}) {
  const { t } = useI18n();
  const c = t.checkin;
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const lines = checkinLines(summary, c);

  async function checkIn(isOpen: boolean) {
    setStatus({ kind: "busy", text: c.locating });
    let at: { lat: number; lng: number };
    try {
      at = await position();
    } catch {
      return setStatus({ kind: "error", text: t.errors.checkin_no_location });
    }
    try {
      setStatus({ kind: "busy", text: c.sending });
      const photoPath = file ? await uploadEvidence(file, "checkin", t.errors) : undefined;
      const r = await postJson("/api/checkins", { restaurantId, isOpen, lat: at.lat, lng: at.lng, photoPath }, t.errors);
      if (!r.ok) return setStatus({ kind: "error", text: r.message });
      setStatus({ kind: "done" });
      router.refresh();
    } catch (err) {
      setStatus({ kind: "error", text: err instanceof Error ? err.message : t.errors.request_failed });
    }
  }

  const busy = status.kind === "busy";
  return (
    <section aria-labelledby="checkin-h" className="space-y-3 border-t pt-6 text-sm">
      <h2 id="checkin-h" className="text-lg font-semibold">{c.title}</h2>
      <div className="flex items-start gap-2" aria-live="polite">
        <Users className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
        {lines.length ? <ul className="font-medium">{lines.map((l) => <li key={l}>{l}</li>)}</ul> : <p className="text-muted-foreground">{c.none}</p>}
      </div>
      <p className="text-muted-foreground">{c.lead}</p>
      {access === "signed_out" ? (
        <Button asChild variant="outline"><Link href={`/login?next=${encodeURIComponent(`/r/${slug}`)}`}>{c.signIn}</Link></Button>
      ) : access === "unconfirmed" ? (
        <p className="border-s-4 border-warn ps-3">{c.confirmEmail}</p>
      ) : access === "demo" ? (
        <p className="border-s-4 border-warn ps-3">{c.demo}</p>
      ) : status.kind === "done" ? (
        <p role="status" className="border-s-4 border-success bg-success-soft p-3">{c.thanks}</p>
      ) : (
        <div className="grid gap-3">
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => checkIn(true)} disabled={busy}><DoorOpen aria-hidden />{c.open}</Button>
            <Button variant="outline" onClick={() => checkIn(false)} disabled={busy}><DoorClosed aria-hidden />{c.closed}</Button>
          </div>
          <div className="grid gap-1">
            <Label htmlFor="checkin-photo">{c.photoLabel}</Label>
            <Input id="checkin-photo" type="file" accept="image/jpeg,image/png,image/webp" capture="environment" onChange={(e) => setFile(e.target.files?.[0] ?? null)} aria-describedby="checkin-photo-hint" />
            <FieldHint id="checkin-photo-hint">{c.photoHint} {fmt(c.radius, { m: checkinRadius(precision) })}</FieldHint>
          </div>
          {busy && <p role="status" className="text-muted-foreground">{status.text}</p>}
          {status.kind === "error" && <p role="alert" className="text-danger">{status.text}</p>}
        </div>
      )}
    </section>
  );
}
