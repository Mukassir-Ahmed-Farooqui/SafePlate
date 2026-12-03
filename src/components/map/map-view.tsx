"use client";
import "leaflet/dist/leaflet.css";
import { useMemo, useState } from "react";
import L from "leaflet";
import { Circle, MapContainer, Marker, Popup, TileLayer, Tooltip } from "react-leaflet";
import { sealSvg, BAND_VAR } from "@/components/seal";
import { SuspendedBadge } from "@/components/suspended-badge";
import type { RestaurantSummary } from "@/lib/data/models";
import { areaStats } from "@/lib/geo/areas";
import { useI18n } from "@/components/layout/providers";
import { suspensionBadge, suspensionBadgeText } from "@/lib/signals/suspension";
import { fmt } from "@/lib/i18n/format";

const HYD: [number, number] = [17.405, 78.45];

function pinIcon(r: RestaurantSummary) {
  return L.divIcon({
    className: "sp-pin",
    html: r.active_suspension
      ? `<span class="sp-pin-suspended">${sealSvg(r.score, r.band, 34, { solidBg: true })}</span>`
      : sealSvg(r.score, r.band, 34, { solidBg: true }),
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    popupAnchor: [0, -16],
  });
}

export default function MapView({ restaurants, height = "100%", initialMode = "pins" }: { restaurants: RestaurantSummary[]; height?: string; initialMode?: "pins" | "heat" }) {
  const { t, locale } = useI18n();
  const [mode, setMode] = useState<"pins" | "heat">(initialMode);
  const heat = useMemo(() => areaStats(restaurants), [restaurants]);

  return (
    <div className="relative h-full w-full" style={{ height }}>
      <div role="radiogroup" aria-label={t.mapPage.layerAria} className="absolute end-3 top-3 z-[500] flex rounded border bg-surface p-1 shadow-sm">
        {(["pins", "heat"] as const).map((m) => (
          <button
            key={m}
            role="radio"
            aria-checked={mode === m}
            onClick={() => setMode(m)}
            className="min-h-9 rounded-sm px-3 text-sm font-medium aria-checked:bg-primary aria-checked:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {m === "pins" ? t.restaurants : t.mapPage.layerHeat}
          </button>
        ))}
      </div>
      <MapContainer center={HYD} zoom={11} scrollWheelZoom={false} className="h-full w-full" attributionControl>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />
        {mode === "pins" &&
          restaurants.map((r) => (
            <Marker key={r.id} position={[r.lat, r.lng]} icon={pinIcon(r)} title={`${r.name}: ${Math.round(r.score)}${r.active_suspension && r.last_suspended_on ? `, ${suspensionBadgeText(suspensionBadge(true, r.last_suspended_on)!, t.common, locale)}` : ""}`} keyboard zIndexOffset={r.active_suspension ? 500 : 0}>
              <Popup>
                <div className="space-y-1">
                  <p className="text-sm font-semibold">{r.name}</p>
                  <p className="text-xs text-muted-foreground">{r.area}{r.location_precision === "locality" ? ` ${t.mapPage.localityPin}` : ""}</p>
                  <p className="text-xs">{fmt(t.common.shareScore, { n: Math.round(r.score) })}</p>
                  {r.active_suspension && <SuspendedBadge on={r.last_suspended_on} />}
                  <a href={`/r/${r.slug}`} className="text-sm font-semibold text-primary underline">{t.mapPage.openProfile}</a>
                </div>
              </Popup>
            </Marker>
          ))}
        {mode === "heat" &&
          heat.map((a) => {
            const band = a.risk >= 35 ? "high_risk" : a.risk >= 15 ? "caution" : "good";
            return (
              <Circle
                key={a.slug}
                center={[a.lat, a.lng]}
                radius={500 + a.count * 120}
                pathOptions={{ color: `hsl(var(${BAND_VAR[band]}))`, fillColor: `hsl(var(${BAND_VAR[band]}))`, fillOpacity: 0.18 + Math.min(0.4, a.risk / 150), weight: 1.5 }}
              >
                <Tooltip>{fmt(t.mapPage.heatTooltip, { name: a.name, count: a.count, avg: Math.round(a.avg_score), high: a.high_risk })}</Tooltip>
              </Circle>
            );
          })}
      </MapContainer>
    </div>
  );
}
