const R = 6_371_000; // metres

export function haversineMeters(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Rough Hyderabad metropolitan bounding box, used to reject nonsense coordinates. */
export const HYD_BBOX = { minLat: 17.1, maxLat: 17.75, minLng: 78.1, maxLng: 78.8 };

export function inHyderabad(p: { lat: number; lng: number }): boolean {
  return p.lat >= HYD_BBOX.minLat && p.lat <= HYD_BBOX.maxLat && p.lng >= HYD_BBOX.minLng && p.lng <= HYD_BBOX.maxLng;
}
