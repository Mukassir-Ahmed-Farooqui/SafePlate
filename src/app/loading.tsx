"use client";
import { Skeleton } from "@/components/ui/skeleton";
import { useI18n } from "@/components/layout/providers";

export default function Loading() {
  const { t } = useI18n();
  return (
    <div className="container space-y-4 py-8" aria-busy="true" aria-label={t.common.loading}>
      <Skeleton className="h-12 w-2/3" />
      <Skeleton className="h-6 w-1/2" />
      <Skeleton className="h-[50vh] w-full" />
    </div>
  );
}
