import type { RestaurantSummary } from "@/lib/data/models";
import { formatDate } from "@/lib/utils";

type ShareInput = Pick<RestaurantSummary, "name" | "area" | "score" | "band" | "active_suspension" | "last_suspended_on" | "cleared_on">;

/** One-line status used by the share card and the share message, e.g. "Licence suspended 1 Dec 2026 · Score 84". */
export function shareStatus(r: ShareInput): string {
  const score = r.band === "no_data" ? "No record yet" : `Score ${Math.round(r.score)}`;
  if (r.active_suspension && r.last_suspended_on) return `Licence suspended ${formatDate(r.last_suspended_on)} · ${score}`;
  if (r.cleared_on) return `Cleared after re-inspection ${formatDate(r.cleared_on)} · ${score}`;
  return score;
}

/** WhatsApp click-to-share link (no API key, opens the app or web.whatsapp.com). */
export function whatsappShareUrl(r: ShareInput, profileUrl: string): string {
  const text = `${r.name}, ${r.area}: ${shareStatus(r)} on SafePlate Hyderabad. Sources and full record: ${profileUrl}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
