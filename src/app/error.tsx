"use client";
import { RotateCcw, TriangleAlert } from "lucide-react";
import { EmptyState } from "@/components/ui/states";
import { Button } from "@/components/ui/button";

/** Route-level error boundary. Shows the digest only (no stack, no message from the server). */
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="container py-12">
      <EmptyState icon={TriangleAlert} title="This page didn't load" action={<Button onClick={reset}><RotateCcw aria-hidden />Try again</Button>}>
        Something failed on our side. {error.digest && <>Reference: <code>{error.digest}</code></>}
      </EmptyState>
    </div>
  );
}
