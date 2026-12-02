import Link from "next/link";
import { FlaskConical, Siren } from "lucide-react";
import type { Dict } from "@/lib/i18n/dictionaries";
import type { OutbreakCluster } from "@/lib/types";
import { fmt } from "@/lib/i18n/format";

export function DemoBanner({ t }: { t: Dict }) {
  return (
    <div className="border-b border-warn/40 bg-warn-soft text-sm">
      <p className="container flex items-center gap-2 py-2">
        <FlaskConical className="size-4 shrink-0 text-warn" aria-hidden />
        <span>{t.demoBanner} <Link href="/methodology#demo" className="font-medium underline">{t.common.learnMore}</Link></span>
      </p>
    </div>
  );
}

export function OutbreakBanner({ t, outbreaks }: { t: Dict; outbreaks: OutbreakCluster[] }) {
  if (!outbreaks.length) return null;
  const reports = outbreaks.reduce((n, o) => n + o.count, 0);
  return (
    <div role="alert" className="border-b border-danger/40 bg-danger-soft">
      <div className="container flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:gap-3">
        <Siren className="size-5 shrink-0 text-danger" aria-hidden />
        <p className="text-sm">
          <strong className="font-semibold text-danger">{t.outbreakTitle}.</strong> {t.outbreakBody}{" "}
          <span className="text-muted-foreground">{fmt(outbreaks.length > 1 ? t.common.outbreakCountsMany : t.common.outbreakCountsOne, { reports, clusters: outbreaks.length })}</span>
        </p>
        <Link href="/restaurants?outbreak=1" className="text-sm font-semibold text-danger underline sm:ms-auto">{t.common.seeAffected}</Link>
      </div>
    </div>
  );
}
