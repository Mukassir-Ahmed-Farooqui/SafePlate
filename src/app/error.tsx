"use client";
import { RotateCcw, TriangleAlert } from "lucide-react";
import { EmptyState } from "@/components/ui/states";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/components/layout/providers";

/** Route-level error boundary. Shows the digest only (no stack, no message from the server). */
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { t } = useI18n();
  return (
    <div className="container py-12">
      <EmptyState icon={TriangleAlert} title={t.common.errorTitle} action={<Button onClick={reset}><RotateCcw aria-hidden />{t.common.tryAgain}</Button>}>
        {t.common.errorBody} {error.digest && <>{t.common.reference} <code>{error.digest}</code></>}
      </EmptyState>
    </div>
  );
}
