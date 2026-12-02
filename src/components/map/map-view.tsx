"use client";
import "leaflet/dist/leaflet.css";
import { useMemo, useState } from "react";
import L from "leaflet";
import { Circle, MapContainer, Marker, Popup, TileLayer, Tooltip } from "react-leaflet";
import { sealSvg, BAND_VAR } from "@/components/seal";
import { SuspendedBadge } from "@/components/suspended-badge";
import type { RestaurantSummary } from "@/lib/data/models";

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

interface AreaHeat { key: string; name: string; lat: number; lng: number; risk: number; count: number }

/** Area heat = mean hygiene deficit (100 − score) of the places we hold records for in that locality. */
function areaHeat(rows: RestaurantSummary[]): AreaHeat[] {
  const by = new Map<string, RestaurantSummary[]>();
  rows.filter((r) => r.band !== "no_data").forEach((r) => by.set(r.area, [...(by.get(r.area) ?? []), r]));
  return [...by.entries()].map(([name, rs]) => ({
    key: name, name, count: rs.length,
    lat: rs.reduce((a, r) => a + r.lat, 0) / rs.length,
    lng: rs.reduce((a, r) => a + r.lng, 0) / rs.length,
    risk: rs.reduce((a, r) => a + (100 - r.score), 0) / rs.length,
  }));
}

export default function MapView({ restaurants, height = "100%" }: { restaurants: RestaurantSummary[]; height?: string }) {
  const [mode, setMode] = useState<"pins" | "heat">("pins");
  const heat = useMemo(() => areaHeat(restaurants), [restaurants]);

  return (
    <div className="relative h-full w-full" style={{ height }}>
      <div role="radiogroup" aria-label="Map layer" className="absolute right-3 top-3 z-[500] flex rounded border bg-surface p-1 shadow-sm">
        {(["pins", "heat"] as const).map((m) => (
          <button
            key={m}
            role="radio"
            aria-checked={mode === m}
            onClick={() => setMode(m)}
            className="min-h-9 rounded-sm px-3 text-sm font-medium aria-checked:bg-primary aria-checked:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {m === "pins" ? "Restaurants" : "Area risk"}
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
            <Marker key={r.id} position={[r.lat, r.lng]} icon={pinIcon(r)} title={`${r.name}: ${Math.round(r.score)}${r.active_suspension ? ", licence suspended" : ""}`} keyboard zIndexOffset={r.active_suspension ? 500 : 0}>
              <Popup>
                <div className="space-y-1">
                  <p className="text-sm font-semibold">{r.name}</p>
                  <p className="text-xs text-muted-foreground">{r.area}{r.location_precision === "locality" ? " (locality pin)" : ""}</p>
                  <p className="text-xs">Score {Math.round(r.score)}</p>
                  {r.active_suspension && <SuspendedBadge />}
                  <a href={`/r/${r.slug}`} className="text-sm font-semibold text-primary underline">Open profile</a>
                </div>
              </Popup>
            </Marker>
          ))}
        {mode === "heat" &&
          heat.map((a) => {
            const band = a.risk >= 35 ? "high_risk" : a.risk >= 15 ? "caution" : "good";
            return (
              <Circle
                key={a.key}
                center={[a.lat, a.lng]}
                radius={500 + a.count * 120}
                pathOptions={{ color: `hsl(var(${BAND_VAR[band]}))`, fillColor: `hsl(var(${BAND_VAR[band]}))`, fillOpacity: 0.18 + Math.min(0.4, a.risk / 150), weight: 1.5 }}
              >
                <Tooltip>{a.name}: {a.count} places, average deficit {a.risk.toFixed(0)}</Tooltip>
              </Circle>
            );
          })}
      </MapContainer>
    </div>
  );
}
