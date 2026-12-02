"use client";
import { Ban, CircleHelp } from "lucide-react";
import { useI18n } from "@/components/layout/providers";
import { suspensionBadge, suspensionBadgeText } from "@/lib/signals/suspension";
import { cn } from "@/lib/utils";

/**
 * Red stamp for a live FSSAI suspension. It says "Licence suspended <date>" for the first 14 days; after that,
 * with no clearance on record, it says the current status is unconfirmed (outlined, not solid) rather than
 * asserting the outlet is still shut.
 */
export function SuspendedBadge({ on, className }: { on: string | null; className?: string }) {
  const { t, locale } = useI18n();
  const b = suspensionBadge(true, on);
  const unconfirmed = b?.kind === "unconfirmed";
  const Icon = unconfirmed ? CircleHelp : Ban;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-xs font-bold tracking-wide",
        unconfirmed ? "border border-danger bg-surface text-danger" : "bg-danger uppercase text-primary-foreground",
        className,
      )}
    >
      <Icon className="size-3.5 shrink-0" aria-hidden />
      {b ? suspensionBadgeText(b, t.common, locale) : t.licenceSuspended}
    </span>
  );
}
