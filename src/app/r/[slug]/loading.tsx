"use client";
import { Skeleton } from "@/components/ui/skeleton";
import { useI18n } from "@/components/layout/providers";

export default function Loading() {
  const { t } = useI18n();
  return (
    <div className="container py-8" aria-busy="true" aria-label={t.common.loading}>
      <div className="flex items-center gap-6 border-b pb-8">
        <Skeleton className="size-36 rounded-full" />
        <div className="flex-1 space-y-3"><Skeleton className="h-10 w-2/3" /><Skeleton className="h-5 w-1/3" /><Skeleton className="h-11 w-72" /></div>
      </div>
      <div className="grid gap-10 py-8 lg:grid-cols-2">
        <div className="space-y-6">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-24 w-full" />)}</div>
        <Skeleton className="h-64 w-full" />
      </div>
    </div>
  );
}
