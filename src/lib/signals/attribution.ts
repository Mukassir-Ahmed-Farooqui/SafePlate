import type { Signal } from "@/lib/types";

/**
 * Who a finding is attributed to, for "… by X" lines. The recording authority when the source names one;
 * otherwise the publishers that reported it; null when neither is known (callers then omit the clause).
 */
export function attribution(s: Pick<Signal, "authority" | "sources">): { kind: "authority" | "reported"; text: string } | null {
  if (s.authority?.trim()) return { kind: "authority", text: s.authority.trim() };
  const publishers = [...new Set(s.sources.map((x) => x.publisher.trim()).filter(Boolean))];
  if (!publishers.length) return null;
  const text = publishers.length === 1 ? publishers[0] : `${publishers.slice(0, -1).join(", ")} and ${publishers.at(-1)}`;
  return { kind: "reported", text };
}
