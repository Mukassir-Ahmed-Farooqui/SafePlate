"use client";
import { useI18n } from "@/components/layout/providers";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { postJson } from "@/components/forms/post-json";

/** Two-step delete: open the dialog, then type DELETE. The server re-checks the confirmation word. */
export function DeleteAccount() {
  const { t } = useI18n();
  const router = useRouter();
  const [word, setWord] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirm(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const r = await postJson("/api/account/delete", { confirm: word }, t.errors);
    if (r.ok) {
      router.replace("/");
      router.refresh();
      return;
    }
    setBusy(false);
    setError(r.message);
  }

  return (
    <Dialog onOpenChange={() => { setWord(""); setError(null); }}>
      <DialogTrigger asChild>
        <Button variant="danger"><Trash2 aria-hidden />Delete my account</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>Delete your account?</DialogTitle>
        <DialogDescription>
          You will be signed out and cannot sign in with this address again. Your follows and alert links are removed. Reports a moderator already
          published stay on the record without your name.
        </DialogDescription>
        <form onSubmit={confirm} className="mt-4 grid gap-3">
          <Label htmlFor="del-word">Type DELETE to confirm</Label>
          <Input id="del-word" autoComplete="off" value={word} onChange={(e) => setWord(e.target.value)} />
          {error && <p role="alert" className="text-sm text-danger">{error}</p>}
          <div className="flex justify-end gap-2">
            <DialogClose asChild><Button type="button" variant="outline">Cancel</Button></DialogClose>
            <Button type="submit" variant="danger" disabled={busy || word !== "DELETE"}>{busy ? "Deleting…" : "Delete permanently"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
