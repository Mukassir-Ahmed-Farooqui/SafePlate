"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, BellRing } from "lucide-react";
import { Button } from "@/components/ui/button";

export function FollowButton({ restaurantId, label }: { restaurantId: string; label: string }) {
  const router = useRouter();
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);
  async function follow() {
    setState("busy");
    const res = await fetch("/api/follows", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ restaurantId }) });
    if (res.status === 401) {
      router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`);
      return;
    }
    const body = await res.json().catch(() => ({}));
    setState(res.ok ? "done" : "error");
    setMessage(res.ok ? "You'll get an email when anything new is recorded here." : body.error ?? "Could not follow right now.");
  }
  return (
    <div className="space-y-1">
      <Button variant="outline" onClick={follow} disabled={state === "busy" || state === "done"} aria-describedby="follow-msg">
        {state === "done" ? <BellRing aria-hidden /> : <Bell aria-hidden />}
        {state === "done" ? "Following" : label}
      </Button>
      <p id="follow-msg" aria-live="polite" className="text-sm text-muted-foreground">{message}</p>
    </div>
  );
}
