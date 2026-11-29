import { cn } from "@/lib/utils";
import { sealSvg, type Band } from "./seal";

const BAND_TEXT: Record<Band, string> = { good: "Good record", caution: "Caution", high_risk: "High risk", no_data: "No record yet" };
const BAND_CLASS: Record<Band, string> = { good: "text-success", caution: "text-warn", high_risk: "text-danger", no_data: "text-muted-foreground" };

/** The one score badge used everywhere. Size sm (lists), md (cards), lg (profile hero). */
export function ScoreSeal({ score, band, size = "md", showLabel = true, labels, className }: {
  score: number; band: Band; size?: "sm" | "md" | "lg"; showLabel?: boolean; labels?: Partial<Record<Band, string>>; className?: string;
}) {
  const px = size === "sm" ? 44 : size === "md" ? 72 : 148;
  const text = labels?.[band] ?? BAND_TEXT[band];
  const aria = band === "no_data" ? `SafePlate score: ${text}` : `SafePlate score ${Math.round(score)} out of 100, ${text}`;
  return (
    <div role="img" aria-label={aria} className={cn("inline-flex shrink-0 items-center gap-3", size === "lg" && "flex-col gap-2", className)}>
      <span className="block" style={{ width: px, height: px }} dangerouslySetInnerHTML={{ __html: sealSvg(score, band, px) }} />
      {showLabel && <span className={cn("font-semibold", BAND_CLASS[band], size === "lg" ? "text-lg" : "text-sm")}>{text}</span>}
    </div>
  );
}
