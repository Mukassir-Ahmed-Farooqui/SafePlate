"use client";
import { BadgeCheck, MessageSquareWarning, ShieldCheck } from "lucide-react";
import type { TrustTier } from "@/lib/types";
import { useI18n } from "@/components/layout/providers";
import { cn } from "@/lib/utils";

/**
 * Trust tiers are told apart by fill, border style, icon AND text — never colour alone.
 * Verified = solid ink, Corroborated = solid outline, Alleged = dashed outline, muted.
 */
const STYLE: Record<TrustTier, { cls: string; Icon: typeof ShieldCheck }> = {
  verified: { cls: "bg-primary text-primary-foreground border-primary", Icon: ShieldCheck },
  corroborated: { cls: "border-primary text-primary bg-surface", Icon: BadgeCheck },
  alleged: { cls: "border-dashed border-muted-foreground text-muted-foreground bg-surface", Icon: MessageSquareWarning },
};

export function TrustBadge({ tier, label, className }: { tier: TrustTier; label?: string; className?: string }) {
  const { t } = useI18n();
  const { cls, Icon } = STYLE[tier];
  return (
    <span
      title={t.common.tierDesc[tier]}
      className={cn("inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 text-xs font-semibold", cls, className)}
    >
      <Icon className="size-3.5" aria-hidden />
      {label ?? t[tier]}
    </span>
  );
}
