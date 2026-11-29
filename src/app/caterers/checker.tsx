"use client";
import { useEffect, useMemo, useState } from "react";
import { ListPlus, Printer, Trash2 } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { ScoreSeal } from "@/components/score-seal";
import type { RestaurantSummary } from "@/lib/data/models";

const KEY = "sp-shortlist-v1";

export function CatererChecker({ all }: { all: RestaurantSummary[] }) {
  const [includeRestaurants, setIncludeRestaurants] = useState(false);
  const [minScore, setMinScore] = useState(85);
  const [shortlist, setShortlist] = useState<string[]>([]);

  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
      // Read after mount (not in a lazy initialiser) so server and first client render match.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (Array.isArray(v)) setShortlist(v.filter((x) => typeof x === "string").slice(0, 20));
    } catch { /* ignore corrupt storage */ }
  }, []);
  useEffect(() => localStorage.setItem(KEY, JSON.stringify(shortlist)), [shortlist]);

  const candidates = useMemo(
    () => all.filter((r) => (includeRestaurants || r.is_caterer) && r.band !== "no_data" && r.score >= minScore && !r.active_suspension).sort((a, b) => b.score - a.score),
    [all, includeRestaurants, minScore],
  );
  const caterersWithoutRecord = all.filter((r) => r.is_caterer && r.band === "no_data");
  const picked = shortlist.map((id) => all.find((r) => r.id === id)).filter(Boolean) as RestaurantSummary[];
  const toggle = (id: string) => setShortlist((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id].slice(0, 20)));

  return (
    <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <section aria-labelledby="cand-h" className="no-print space-y-4">
        <h2 id="cand-h" className="text-xl font-semibold">Candidates</h2>
        <div className="flex flex-wrap items-end gap-6 rounded border bg-surface p-4">
          <div className="grid gap-2">
            <Label htmlFor="min">Minimum score: <span className="tabular font-bold">{minScore}</span></Label>
            <input id="min" type="range" min={50} max={100} step={5} value={minScore} onChange={(e) => setMinScore(Number(e.target.value))} className="w-56 accent-[hsl(var(--primary))]" />
          </div>
          <div className="flex items-center gap-2">
            <Switch id="inc" checked={includeRestaurants} onCheckedChange={setIncludeRestaurants} />
            <Label htmlFor="inc">Include restaurants</Label>
          </div>
        </div>
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {candidates.length} match. Places with a live licence suspension are always excluded. Places with no record are listed separately, because no record is not a clean record.
        </p>
        <ul>
          {candidates.map((r) => (
            <li key={r.id} className="flex items-center gap-3 border-b py-3">
              <ScoreSeal score={r.score} band={r.band} size="sm" showLabel={false} />
              <div className="min-w-0 flex-1">
                <Link href={`/r/${r.slug}`} className="font-semibold hover:underline">{r.name}</Link>
                <p className="text-sm text-muted-foreground">{r.area}{r.is_caterer ? ", caterer" : ""}</p>
              </div>
              <Button size="sm" variant={shortlist.includes(r.id) ? "default" : "outline"} onClick={() => toggle(r.id)} aria-pressed={shortlist.includes(r.id)}>
                <ListPlus aria-hidden />{shortlist.includes(r.id) ? "Shortlisted" : "Shortlist"}
              </Button>
            </li>
          ))}
        </ul>
        {caterersWithoutRecord.length > 0 && (
          <details className="rounded border p-4">
            <summary className="cursor-pointer font-medium">Caterers with no record yet ({caterersWithoutRecord.length})</summary>
            <ul className="mt-2 text-sm">{caterersWithoutRecord.map((r) => <li key={r.id}><Link className="underline" href={`/r/${r.slug}`}>{r.name}</Link>, {r.area}</li>)}</ul>
          </details>
        )}
      </section>

      <section aria-labelledby="short-h" className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 id="short-h" className="text-xl font-semibold">Your shortlist</h2>
          <Button variant="outline" size="sm" onClick={() => window.print()} disabled={!picked.length} className="no-print"><Printer aria-hidden />Print</Button>
        </div>
        {picked.length === 0 ? (
          <p className="border-l-4 pl-4 text-muted-foreground">Add places from the candidates list to compare them here.</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="border-b text-left"><tr><th scope="col" className="py-2">Name</th><th scope="col">Score</th><th scope="col">Last official record</th><th scope="col"><span className="sr-only">Remove</span></th></tr></thead>
            <tbody>
              {picked.map((r) => (
                <tr key={r.id} className="border-b">
                  <td className="py-2 font-medium">{r.name}<div className="text-xs text-muted-foreground">{r.area}</div></td>
                  <td className="tabular font-bold">{Math.round(r.score)}</td>
                  <td className="tabular">{r.last_official_on ?? "None"}</td>
                  <td className="no-print text-right"><Button size="icon" variant="ghost" onClick={() => toggle(r.id)} aria-label={`Remove ${r.name}`}><Trash2 aria-hidden /></Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
