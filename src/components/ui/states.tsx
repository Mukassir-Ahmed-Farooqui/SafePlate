import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** Empty and error states: say what happened and what to do next. */
export function EmptyState({ icon: Icon, title, children, action, className }: {
  icon: LucideIcon; title: string; children?: React.ReactNode; action?: React.ReactNode; className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-start gap-3 border-l-4 border-border py-6 pl-6", className)}>
      <Icon className="size-6 text-muted-foreground" aria-hidden />
      <h2 className="text-lg font-semibold">{title}</h2>
      {children && <div className="max-w-prose text-muted-foreground">{children}</div>}
      {action}
    </div>
  );
}
