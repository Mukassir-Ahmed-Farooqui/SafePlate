import { Ban } from "lucide-react";
import { cn } from "@/lib/utils";

/** Red "Licence suspended" stamp, shown wherever a live FSSAI suspension is on record. */
export function SuspendedBadge({ label = "Licence suspended", className }: { label?: string; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-sm bg-danger px-2 py-0.5 text-xs font-bold uppercase tracking-wide text-primary-foreground", className)}>
      <Ban className="size-3.5" aria-hidden />
      {label}
    </span>
  );
}
