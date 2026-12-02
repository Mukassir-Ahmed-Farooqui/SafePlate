"use client";
import { cn } from "@/lib/utils";
import { useI18n } from "@/components/layout/providers";
import { fmt } from "@/lib/i18n/format";
import { sealSvg, type Band } from "./seal";

const BAND_CLASS: Record<Band, string> = { good: "text-success", caution: "text-warn", high_risk: "text-danger", no_data: "text-muted-foreground" };

/** The one score badge used everywhere. Size sm (lists), md (cards), lg (profile hero). */
export function ScoreSeal({ score, band, size = "md", showLabel = true, labels, className }: {
  score: number; band: Band; size?: "sm" | "md" | "lg"; showLabel?: boolean; labels?: Partial<Record<Band, string>>; className?: string;
}) {
  const { t } = useI18n();
  const px = size === "sm" ? 44 : size === "md" ? 72 : 148;
  const text = labels?.[band] ?? { good: t.good, caution: t.caution, high_risk: t.highRisk, no_data: t.noData }[band];
  const aria = band === "no_data" ? fmt(t.common.scoreAriaNoData, { band: text }) : fmt(t.common.scoreAria, { n: Math.round(score), band: text });
  return (
    <div role="img" aria-label={aria} className={cn("inline-flex shrink-0 items-center gap-3", size === "lg" && "flex-col gap-2", className)}>
      <span className="block" style={{ width: px, height: px }} dangerouslySetInnerHTML={{ __html: sealSvg(score, band, px) }} />
      {showLabel && <span className={cn("font-semibold", BAND_CLASS[band], size === "lg" ? "text-lg" : "text-sm")}>{text}</span>}
    </div>
  );
}
