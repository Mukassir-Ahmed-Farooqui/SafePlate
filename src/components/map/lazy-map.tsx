"use client";
import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";

/** Leaflet touches `window`, so it is loaded only in the browser and only when rendered. */
export const LazyMap = dynamic(() => import("./map-view"), {
  ssr: false,
  loading: () => <Skeleton className="h-full w-full rounded-none" />,
});
