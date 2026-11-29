import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="container space-y-4 py-8" aria-busy="true" aria-label="Loading restaurants">
      <Skeleton className="h-10 w-56" />
      <Skeleton className="h-24 w-full" />
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className="flex items-center gap-4"><Skeleton className="size-11 rounded-full" /><Skeleton className="h-10 flex-1" /></div>
      ))}
    </div>
  );
}
