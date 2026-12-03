"use client";
import { useI18n } from "@/components/layout/providers";
import { useCallback, useId, useState } from "react";
import { Camera, CheckCircle2, LocateFixed, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { FieldError, FieldHint, Label } from "@/components/ui/label";
import { Checkbox, Switch } from "@/components/ui/switch";
import { Turnstile } from "@/components/forms/turnstile";
import { dHashOf, uploadEvidence } from "@/components/forms/upload";
import { apiErrorMessage } from "@/components/forms/post-json";

const CATEGORIES = ["pests", "rotten", "expired", "dirty_storage", "no_licence", "sickness", "other"] as const;

type Status = { kind: "idle" } | { kind: "busy"; step: string } | { kind: "error"; message: string; fields?: Record<string, string> } | { kind: "done"; geo: string };

export function ReportForm({ options, initialSlug, demo }: { options: { id: string; slug: string; label: string }[]; initialSlug?: string; demo: boolean }) {
  const { t } = useI18n();
  const p = t.reportPage;
  const ids = { restaurant: useId(), category: useId(), desc: useId(), photo: useId(), name: useId() };
  const initial = options.find((o) => o.slug === initialSlug)?.id ?? "";
  const [restaurantId, setRestaurantId] = useState(initial);
  const [category, setCategory] = useState<string>("pests");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [showName, setShowName] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [consent, setConsent] = useState(false);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const onToken = useCallback((t: string | null) => setToken(t), []);
  const fieldErr = status.kind === "error" ? status.fields ?? {} : {};

  function locate() {
    navigator.geolocation?.getCurrentPosition(
      (p) => setCoords({ lat: +p.coords.latitude.toFixed(5), lng: +p.coords.longitude.toFixed(5) }),
      () => setStatus({ kind: "error", message: p.locDeclined }),
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (demo) {
      setStatus({ kind: "error", message: p.demo });
      return;
    }
    try {
      let photoPath: string | undefined;
      let photoDhash: string | undefined;
      if (file) {
        if (file.size > 5 * 1024 * 1024) throw new Error(p.photoTooBig);
        setStatus({ kind: "busy", step: p.uploading });
        [photoPath, photoDhash] = await Promise.all([uploadEvidence(file, "report", t.errors), dHashOf(file)]);
      }
      setStatus({ kind: "busy", step: p.sending });
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          restaurantId, category, description, isSickness: category === "sickness", showName,
          displayName: showName && displayName ? displayName : undefined, photoPath, photoDhash,
          deviceLat: coords?.lat, deviceLng: coords?.lng, turnstileToken: token ?? undefined, consent,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        const fields = Object.fromEntries((body.fields ?? []).map((f: { path: string; message: string }) => [f.path, f.message]));
        setStatus({ kind: "error", message: apiErrorMessage(res.status, body, t.errors), fields });
        return;
      }
      setStatus({ kind: "done", geo: body.geoCheck });
    } catch (err) {
      setStatus({ kind: "error", message: err instanceof Error ? err.message : p.sendFailed });
    }
  }

  if (status.kind === "done") {
    return (
      <div role="status" className="mt-8 space-y-2 border-s-4 border-success bg-success-soft p-4">
        <p className="flex items-center gap-2 font-semibold text-success"><CheckCircle2 aria-hidden />{p.sentTitle}</p>
        <p className="text-sm">
          {status.geo === "pass" ? p.geoPass : status.geo === "fail" ? p.geoFail : p.geoNone} {p.reviewTime}
        </p>
      </div>
    );
  }

  const busy = status.kind === "busy";
  return (
    <form onSubmit={submit} className="mt-8 grid gap-6" noValidate>
      <div className="grid gap-2">
        <Label htmlFor={ids.restaurant}>{p.where}</Label>
        <select id={ids.restaurant} required value={restaurantId} onChange={(e) => setRestaurantId(e.target.value)} className="min-h-11 rounded border border-input bg-surface px-3" aria-invalid={!!fieldErr.restaurantId}>
          <option value="" disabled>{p.choose}</option>
          {options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
        </select>
        <FieldError>{fieldErr.restaurantId && p.chooseErr}</FieldError>
      </div>

      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-medium">{p.what}</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {CATEGORIES.map((value) => (
            <label key={value} className="flex min-h-11 cursor-pointer items-center gap-3 rounded border bg-surface px-3 has-[:checked]:border-primary has-[:checked]:bg-accent">
              <input type="radio" name="category" value={value} checked={category === value} onChange={() => setCategory(value)} className="size-4 accent-[hsl(var(--primary))]" />
              <span className="text-sm">{p.cats[value]}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-2">
        <Label htmlFor={ids.desc}>{p.describe}</Label>
        <Textarea id={ids.desc} required minLength={10} maxLength={1500} value={description} onChange={(e) => setDescription(e.target.value)} aria-describedby={`${ids.desc}-hint`} aria-invalid={!!fieldErr.description} />
        <FieldHint id={`${ids.desc}-hint`}>{p.describeHint} {description.length}/1500</FieldHint>
        <FieldError>{fieldErr.description}</FieldError>
      </div>

      <div className="grid gap-2">
        <Label htmlFor={ids.photo}>{p.photo}</Label>
        <Input id={ids.photo} type="file" accept="image/jpeg,image/png,image/webp" capture="environment" onChange={(e) => setFile(e.target.files?.[0] ?? null)} aria-describedby={`${ids.photo}-hint`} />
        <FieldHint id={`${ids.photo}-hint`}>
          <Camera className="me-1 inline size-4" aria-hidden />{p.photoHint}
        </FieldHint>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" variant="outline" onClick={locate}><LocateFixed aria-hidden />{coords ? p.locAdded : p.addLoc}</Button>
        <span className="text-sm text-muted-foreground" aria-live="polite">{coords ? `${coords.lat}, ${coords.lng}` : p.locHint}</span>
      </div>

      <div className="grid gap-3 rounded border bg-surface p-4">
        <div className="flex items-center gap-3">
          <Switch id={ids.name} checked={showName} onCheckedChange={setShowName} />
          <Label htmlFor={ids.name}>{p.showName}</Label>
        </div>
        {showName ? (
          <Input aria-label={p.nameToShow} placeholder={p.nameToShow} maxLength={60} value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
        ) : (
          <p className="text-sm text-muted-foreground">{p.anonymous}</p>
        )}
      </div>

      <label className="flex items-start gap-3 text-sm">
        <Checkbox checked={consent} onCheckedChange={(v) => setConsent(v === true)} aria-invalid={!!fieldErr.consent} className="mt-0.5" />
        <span>{p.consent.split(/(\{terms\}|\{privacy\})/).map((part, i) =>
          part === "{terms}" ? <a key={i} className="underline" href="/terms">{p.consentTerms}</a>
          : part === "{privacy}" ? <a key={i} className="underline" href="/privacy">{p.consentPrivacy}</a>
          : part)}</span>
      </label>
      <FieldError>{fieldErr.consent && p.confirmErr}</FieldError>

      <Turnstile onToken={onToken} />

      {status.kind === "error" && <p role="alert" className="rounded border border-danger/40 bg-danger-soft px-3 py-2 text-sm text-danger">{status.message}</p>}

      <div>
        <Button type="submit" size="lg" disabled={busy || !restaurantId || !consent || description.trim().length < 10}>
          <Send aria-hidden />{busy ? `${status.step}…` : p.send}
        </Button>
      </div>
    </form>
  );
}
