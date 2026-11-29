import Link from "next/link";
import { Ban, MapPin } from "lucide-react";
import { ScoreSeal } from "@/components/score-seal";
import type { RestaurantSummary } from "@/lib/data/models";
import { formatDate } from "@/lib/utils";

/** One line of the register. Used by lists, the caterer checker and search results. */
export function RestaurantRow({ r, action }: { r: RestaurantSummary; action?: React.ReactNode }) {
  return (
    <li className="flex items-center gap-4 border-b py-3 last:border-b-0">
      <ScoreSeal score={r.score} band={r.band} size="sm" showLabel={false} />
      <div className="min-w-0 flex-1">
        <Link href={`/r/${r.slug}`} className="font-semibold hover:text-primary hover:underline">
          {r.name}
        </Link>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" aria-hidden />{r.area}</span>
          {r.cuisine && <span>{r.cuisine}</span>}
          {r.last_official_on && <span>Last official record {formatDate(r.last_official_on)}</span>}
        </p>
        {r.active_suspension && (
          <p className="mt-1 inline-flex items-center gap-1 rounded-sm bg-danger-soft px-2 py-0.5 text-xs font-semibold text-danger">
            <Ban className="size-3.5" aria-hidden /> FSSAI licence suspended
          </p>
        )}
      </div>
      {action}
    </li>
  );
}
