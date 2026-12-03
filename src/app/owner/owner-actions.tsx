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
  const o = t.owner;
  const router = useRouter();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(fn: () => Promise<{ ok: boolean; message?: string }>, success: string) {
    setBusy(true);
    setMsg(null);
    const r = await fn().catch((e: Error) => ({ ok: false, message: e.message }));
    setBusy(false);
    setMsg({ ok: r.ok, text: r.ok ? success : r.message ?? o.failed });
    if (r.ok) router.refresh();
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" disabled={disabled}>{o.respond}</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>{o.respondTitle}</DialogTitle>
        <DialogDescription>{title}</DialogDescription>
        <Tabs defaultValue="reply">
          <TabsList>
            <TabsTrigger value="reply"><MessageCircleReply className="size-4" aria-hidden />{o.tabReply}</TabsTrigger>
            <TabsTrigger value="fix"><Wrench className="size-4" aria-hidden />{o.tabFix}</TabsTrigger>
            <TabsTrigger value="appeal"><Gavel className="size-4" aria-hidden />{o.tabAppeal}</TabsTrigger>
          </TabsList>
          <TabsContent value="reply">
            <form className="grid gap-3" onSubmit={(e) => {
              e.preventDefault();
              const body = String(new FormData(e.currentTarget).get("body") ?? "");
              run(() => postJson("/api/owner/respond", { signalId, body }, t.errors), o.replySent);
            }}>
              <Label htmlFor="reply-body">{o.replyLabel}</Label>
              <Textarea id="reply-body" name="body" required minLength={10} maxLength={2000} />
              <FieldHint>{o.replyHint}</FieldHint>
              <Button type="submit" disabled={busy}>{o.sendReply}</Button>
            </form>
          </TabsContent>
          <TabsContent value="fix">
            <form className="grid gap-3" onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              const file = fd.get("proof") as File | null;
              const description = String(fd.get("description") ?? "");
              run(async () => {
                if (!file || !file.size) return { ok: false, message: o.attachProof };
                const proofPath = await uploadEvidence(file, "corrective", t.errors);
                return postJson("/api/owner/corrective", { signalId, description, proofPath }, t.errors);
              }, o.proofSent);
            }}>
              <Label htmlFor="fix-desc">{o.fixLabel}</Label>
              <Textarea id="fix-desc" name="description" required minLength={10} maxLength={1500} />
              <Label htmlFor="fix-proof">{o.proofLabel}</Label>
              <Input id="fix-proof" name="proof" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" required />
              <FieldHint>{o.fixHint}</FieldHint>
              <Button type="submit" disabled={busy}>{o.submitProof}</Button>
            </form>
          </TabsContent>
          <TabsContent value="appeal">
            <form className="grid gap-3" onSubmit={(e) => {
              e.preventDefault();
              const grounds = String(new FormData(e.currentTarget).get("grounds") ?? "");
              run(() => postJson("/api/owner/appeal", { signalId, grounds }, t.errors), o.appealSent);
            }}>
              <Label htmlFor="appeal-grounds">{o.appealLabel}</Label>
              <Textarea id="appeal-grounds" name="grounds" required minLength={20} maxLength={3000} />
              <FieldHint>{o.appealHint}</FieldHint>
              <Button type="submit" disabled={busy}>{o.fileAppeal}</Button>
            </form>
          </TabsContent>
        </Tabs>
        {msg && <p role="status" className={msg.ok ? "text-sm text-success" : "text-sm text-danger"}>{msg.text}</p>}
      </DialogContent>
    </Dialog>
  );
}
