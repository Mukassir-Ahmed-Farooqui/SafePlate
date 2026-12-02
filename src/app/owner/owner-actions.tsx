"use client";
import { useI18n } from "@/components/layout/providers";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Gavel, MessageCircleReply, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input, Textarea } from "@/components/ui/input";
import { FieldHint, Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { postJson } from "@/components/forms/post-json";
import { uploadEvidence } from "@/components/forms/upload";

/** Reply, upload fix proof, or appeal — for one signal on a restaurant the user owns. */
export function OwnerActions({ signalId, title, disabled }: { signalId: string; title: string; disabled?: boolean }) {
  const { t } = useI18n();
  const router = useRouter();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(fn: () => Promise<{ ok: boolean; message?: string }>, success: string) {
    setBusy(true);
    setMsg(null);
    const r = await fn().catch((e: Error) => ({ ok: false, message: e.message }));
    setBusy(false);
    setMsg({ ok: r.ok, text: r.ok ? success : r.message ?? "Failed." });
    if (r.ok) router.refresh();
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" disabled={disabled}>Respond</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>Respond to this signal</DialogTitle>
        <DialogDescription>{title}</DialogDescription>
        <Tabs defaultValue="reply">
          <TabsList>
            <TabsTrigger value="reply"><MessageCircleReply className="size-4" aria-hidden />Reply</TabsTrigger>
            <TabsTrigger value="fix"><Wrench className="size-4" aria-hidden />Fix proof</TabsTrigger>
            <TabsTrigger value="appeal"><Gavel className="size-4" aria-hidden />Appeal</TabsTrigger>
          </TabsList>
          <TabsContent value="reply">
            <form className="grid gap-3" onSubmit={(e) => {
              e.preventDefault();
              const body = String(new FormData(e.currentTarget).get("body") ?? "");
              run(() => postJson("/api/owner/respond", { signalId, body }, t.errors), "Reply sent. It appears publicly once a moderator checks it (usually within 24 hours).");
            }}>
              <Label htmlFor="reply-body">Your public reply</Label>
              <Textarea id="reply-body" name="body" required minLength={10} maxLength={2000} />
              <FieldHint>Be factual: what happened and what you changed. Replies are published under the business name.</FieldHint>
              <Button type="submit" disabled={busy}>Send reply</Button>
            </form>
          </TabsContent>
          <TabsContent value="fix">
            <form className="grid gap-3" onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              const file = fd.get("proof") as File | null;
              const description = String(fd.get("description") ?? "");
              run(async () => {
                if (!file || !file.size) return { ok: false, message: "Attach a photo or PDF as proof." };
                const proofPath = await uploadEvidence(file, "corrective", t.errors);
                return postJson("/api/owner/corrective", { signalId, description, proofPath }, t.errors);
              }, "Proof submitted. Once reviewed it earns the Corrective action badge and recovers part of the score.");
            }}>
              <Label htmlFor="fix-desc">What did you fix?</Label>
              <Textarea id="fix-desc" name="description" required minLength={10} maxLength={1500} />
              <Label htmlFor="fix-proof">Proof (photo, pest-control certificate, lab report)</Label>
              <Input id="fix-proof" name="proof" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" required />
              <FieldHint>Reviewed proof recovers 30% of this signal&apos;s deduction; a re-inspection that confirms it recovers 60%.</FieldHint>
              <Button type="submit" disabled={busy}>Submit proof</Button>
            </form>
          </TabsContent>
          <TabsContent value="appeal">
            <form className="grid gap-3" onSubmit={(e) => {
              e.preventDefault();
              const grounds = String(new FormData(e.currentTarget).get("grounds") ?? "");
              run(() => postJson("/api/owner/appeal", { signalId, grounds }, t.errors), "Appeal filed. A moderator must respond within 7 days; the signal is marked as under appeal meanwhile.");
            }}>
              <Label htmlFor="appeal-grounds">Why is this signal wrong?</Label>
              <Textarea id="appeal-grounds" name="grounds" required minLength={20} maxLength={3000} />
              <FieldHint>For example: wrong outlet, the order was later withdrawn, or the source misreported. Attach links where possible.</FieldHint>
              <Button type="submit" disabled={busy}>File appeal</Button>
            </form>
          </TabsContent>
        </Tabs>
        {msg && <p role="status" className={msg.ok ? "text-sm text-success" : "text-sm text-danger"}>{msg.text}</p>}
      </DialogContent>
    </Dialog>
  );
}
