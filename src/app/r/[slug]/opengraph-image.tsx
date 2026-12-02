import { ImageResponse } from "next/og";
import { repo } from "@/lib/data";
import { shareStatus } from "@/lib/share";

export const alt = "SafePlate Hyderabad hygiene record";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Fixed hex values: the share card is rendered outside the page, so CSS variables are not available.
const INK = "#123E5C";
const PAPER = "#F5F7F6";
const BAND = { good: "#1B7340", caution: "#9A5200", high_risk: "#B3261E", no_data: "#4B5B66" } as const;

/** Per-restaurant share card, e.g. "Nimrah Cafe and Bakery — Licence suspended 1 Dec 2026 · Score 84". */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const r = /^[a-z0-9-]{2,120}$/.test(slug) ? await repo.getRestaurant(slug) : null;
  const color = r ? BAND[r.band] : INK;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: PAPER, padding: 64, borderTop: `24px solid ${color}` }}>
        <div style={{ display: "flex", fontSize: 30, color: INK, fontWeight: 700 }}>SafePlate Hyderabad</div>
        {r ? (
          <div style={{ display: "flex", alignItems: "center", gap: 48 }}>
            <div style={{ width: 220, height: 220, borderRadius: 9999, border: `14px solid ${color}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 96, fontWeight: 800, color }}>
              {r.band === "no_data" ? "–" : Math.round(r.score)}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 16, maxWidth: 760 }}>
              <div style={{ fontSize: 64, fontWeight: 800, color: "#14212B", lineHeight: 1.05 }}>{r.name}</div>
              <div style={{ fontSize: 32, color: "#4B5B66" }}>{r.area}</div>
              <div style={{ fontSize: 36, fontWeight: 700, color }}>{shareStatus(r)}</div>
            </div>
          </div>
        ) : (
          <div style={{ fontSize: 64, fontWeight: 800, color: INK }}>Know before you eat in Hyderabad.</div>
        )}
        <div style={{ display: "flex", fontSize: 24, color: "#4B5B66" }}>Official records, news and citizen evidence, with sources. safeplate-hyderabad.vercel.app</div>
      </div>
    ),
    size,
  );
}
