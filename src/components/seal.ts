import type { ScoreResult } from "@/lib/scoring/score";

/**
 * The SafePlate seal: a stamp-like dial of 48 ticks, lit in proportion to the score, with the number
 * in the middle. One geometry is used everywhere (lists, profile, map pins, the printed sticker).
 * Inputs are numbers and enum values only, so the generated SVG string is safe to inline.
 */
export type Band = ScoreResult["band"];
export const BAND_VAR: Record<Band, string> = { good: "--success", caution: "--warn", high_risk: "--danger", no_data: "--muted-foreground" };

const TICKS = 48;

export function sealSvg(score: number, band: Band, size: number, opts: { solidBg?: boolean; colorOverride?: string } = {}): string {
  const s = Math.max(0, Math.min(100, Math.round(score)));
  const lit = band === "no_data" ? 0 : Math.round((s / 100) * TICKS);
  const color = opts.colorOverride ?? `hsl(var(${BAND_VAR[band]}))`;
  const dim = opts.colorOverride ? "#d0d7dc" : "hsl(var(--border))";
  const c = 50;
  const ticks: string[] = [];
  for (let i = 0; i < TICKS; i += 1) {
    const a = (i / TICKS) * Math.PI * 2 - Math.PI / 2;
    const r1 = 41;
    const r2 = i % 4 === 0 ? 49 : 47;
    const x1 = (c + r1 * Math.cos(a)).toFixed(2);
    const y1 = (c + r1 * Math.sin(a)).toFixed(2);
    const x2 = (c + r2 * Math.cos(a)).toFixed(2);
    const y2 = (c + r2 * Math.sin(a)).toFixed(2);
    ticks.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${i < lit ? color : dim}" stroke-width="2.6" stroke-linecap="round"/>`);
  }
  const label = band === "no_data" ? "–" : String(s);
  const bg = opts.solidBg ? `<circle cx="50" cy="50" r="50" fill="${opts.colorOverride ? "#fff" : "hsl(var(--surface))"}"/>` : "";
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true" focusable="false">` +
    bg +
    ticks.join("") +
    `<circle cx="50" cy="50" r="36" fill="none" stroke="${color}" stroke-width="2.5"/>` +
    `<text x="50" y="${size < 48 ? 61 : 59}" text-anchor="middle" font-family="var(--font-geist-sans), system-ui, sans-serif" font-weight="700" font-size="${size < 48 ? 34 : 30}" fill="${color}" style="font-variant-numeric: tabular-nums">${label}</text>` +
    `</svg>`
  );
}
