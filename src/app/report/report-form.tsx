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

const CATEGORIES = [
  ["pests", "Pests: cockroaches, rats, flies"],
  ["rotten", "Rotten or spoiled food"],
  ["expired", "Expired packaged food"],
  ["dirty_storage", "Dirty kitchen or storage"],
  ["no_licence", "No FSSAI licence displayed"],
  ["sickness", "I fell ill after eating here"],
  ["other", "Something else"],
] as const;

type Status = { kind: "idle" } | { kind: "busy"; step: string } | { kind: "error"; message: string; fields?: Record<string, string> } | { kind: "done"; geo: string };

export function ReportForm({ options, initialSlug, demo }: { options: { id: string; slug: string; label: string }[]; initialSlug?: string; demo: boolean }) {
  const { t } = useI18n();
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
      () => setStatus({ kind: "error", message: "Location permission was declined. You can still send the report." }),
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (demo) {
      setStatus({ kind: "error", message: "Demo mode: reports are not stored. Connect Supabase to accept real reports." });
      return;
    }
    try {
      let photoPath: string | undefined;
      let photoDhash: string | undefined;
      if (file) {
        if (file.size > 5 * 1024 * 1024) throw new Error("Photo is larger than 5 MB.");
        setStatus({ kind: "busy", step: "Uploading photo" });
        [photoPath, photoDhash] = await Promise.all([uploadEvidence(file, "report", t.errors), dHashOf(file)]);
      }
      setStatus({ kind: "busy", step: "Sending report" });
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
        setStatus({ kind: "error", message: body.error ?? "The report could not be sent.", fields });
        return;
      }
      setStatus({ kind: "done", geo: body.geoCheck });
    } catch (err) {
      setStatus({ kind: "error", message: err instanceof Error ? err.message : "The report could not be sent." });
    }
  }

  if (status.kind === "done") {
    return (
      <div role="status" className="mt-8 space-y-2 border-l-4 border-success bg-success-soft p-4">
        <p className="flex items-center gap-2 font-semibold text-success"><CheckCircle2 aria-hidden />Report sent for review</p>
        <p className="text-sm">
          {status.geo === "pass" ? "Your photo was taken at the premises, so this report will count as corroborated once approved." :
            status.geo === "fail" ? "Your photo's location did not match the premises, so it will count as an allegation." :
            "Your report will be shown as an allegation once approved."} A moderator reviews reports within 48 hours.
        </p>
      </div>
    );
  }

  const busy = status.kind === "busy";
  return (
    <form onSubmit={submit} className="mt-8 grid gap-6" noValidate>
      <div className="grid gap-2">
        <Label htmlFor={ids.restaurant}>Where did this happen?</Label>
        <select id={ids.restaurant} required value={restaurantId} onChange={(e) => setRestaurantId(e.target.value)} className="min-h-11 rounded border border-input bg-surface px-3" aria-invalid={!!fieldErr.restaurantId}>
          <option value="" disabled>Choose a restaurant</option>
          {options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
        </select>
        <FieldError>{fieldErr.restaurantId && "Choose a restaurant from the list."}</FieldError>
      </div>

      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-medium">What did you see?</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {CATEGORIES.map(([value, label]) => (
            <label key={value} className="flex min-h-11 cursor-pointer items-center gap-3 rounded border bg-surface px-3 has-[:checked]:border-primary has-[:checked]:bg-accent">
              <input type="radio" name="category" value={value} checked={category === value} onChange={() => setCategory(value)} className="size-4 accent-[hsl(var(--primary))]" />
              <span className="text-sm">{label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-2">
        <Label htmlFor={ids.desc}>Describe it</Label>
        <Textarea id={ids.desc} required minLength={10} maxLength={1500} value={description} onChange={(e) => setDescription(e.target.value)} aria-describedby={`${ids.desc}-hint`} aria-invalid={!!fieldErr.description} />
        <FieldHint id={`${ids.desc}-hint`}>What, when and where in the premises. Stick to what you saw; avoid guesses about people. {description.length}/1500</FieldHint>
        <FieldError>{fieldErr.description}</FieldError>
      </div>

      <div className="grid gap-2">
        <Label htmlFor={ids.photo}>Photo (optional, strongly recommended)</Label>
        <Input id={ids.photo} type="file" accept="image/jpeg,image/png,image/webp" capture="environment" onChange={(e) => setFile(e.target.files?.[0] ?? null)} aria-describedby={`${ids.photo}-hint`} />
        <FieldHint id={`${ids.photo}-hint`}>
          <Camera className="mr-1 inline size-4" aria-hidden />JPEG, PNG or WebP up to 5 MB. Take it on the spot with location on: a photo taken within 200 m of the premises counts as corroborated. Location data is removed before publishing.
        </FieldHint>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" variant="outline" onClick={locate}><LocateFixed aria-hidden />{coords ? "Location added" : "Add my location"}</Button>
        <span className="text-sm text-muted-foreground" aria-live="polite">{coords ? `${coords.lat}, ${coords.lng}` : "Optional. Used only to place the report on the map."}</span>
      </div>

      <div className="grid gap-3 rounded border bg-surface p-4">
        <div className="flex items-center gap-3">
          <Switch id={ids.name} checked={showName} onCheckedChange={setShowName} />
          <Label htmlFor={ids.name}>Show my name publicly</Label>
        </div>
        {showName ? (
          <Input aria-label="Name to show" placeholder="Name to show" maxLength={60} value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
        ) : (
          <p className="text-sm text-muted-foreground">Your report will appear as &quot;Anonymous&quot;. Moderators can see your account, so we can act on abuse.</p>
        )}
      </div>

      <label className="flex items-start gap-3 text-sm">
        <Checkbox checked={consent} onCheckedChange={(v) => setConsent(v === true)} aria-invalid={!!fieldErr.consent} className="mt-0.5" />
        <span>This report is true to the best of my knowledge. I agree to the <a className="underline" href="/terms">terms</a> and the <a className="underline" href="/privacy">privacy notice</a>, and I understand false reports can be removed and may have legal consequences.</span>
      </label>
      <FieldError>{fieldErr.consent && "Please confirm before sending."}</FieldError>

      <Turnstile onToken={onToken} />

      {status.kind === "error" && <p role="alert" className="rounded border border-danger/40 bg-danger-soft px-3 py-2 text-sm text-danger">{status.message}</p>}

      <div>
        <Button type="submit" size="lg" disabled={busy || !restaurantId || !consent || description.trim().length < 10}>
          <Send aria-hidden />{busy ? `${status.step}…` : "Send report"}
        </Button>
      </div>
    </form>
  );
}
