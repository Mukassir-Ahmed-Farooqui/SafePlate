"use client";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export interface JumpOption { slug: string; label: string }

/**
 * Search box that jumps straight to a profile when the text matches a listed place, else searches the list.
 * Without JavaScript it is a plain GET form to /restaurants, so it always works.
 */
export function RestaurantJump({ options, label, placeholder, button }: { options: JumpOption[]; label: string; placeholder: string; button: string }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const listId = useId();

  function submit(e: React.FormEvent) {
    const v = q.trim().toLowerCase();
    if (!v) return;
    e.preventDefault();
    const hit = options.find((o) => o.label.toLowerCase() === v) ?? (() => {
      const starts = options.filter((o) => o.label.toLowerCase().startsWith(v));
      return starts.length === 1 ? starts[0] : undefined;
    })();
    router.push(hit ? `/r/${hit.slug}` : `/restaurants?q=${encodeURIComponent(q.trim())}`);
  }

  return (
    <form role="search" action="/restaurants" onSubmit={submit} className="flex w-full max-w-xl gap-2">
      <label htmlFor="jump-q" className="sr-only">{label}</label>
      <Input
        id="jump-q" name="q" type="search" list={listId} placeholder={placeholder} maxLength={80} autoComplete="off"
        value={q} onChange={(e) => setQ(e.target.value)} className="min-h-12 text-lg"
      />
      <datalist id={listId}>{options.map((o) => <option key={o.slug} value={o.label} />)}</datalist>
      <Button type="submit" size="lg"><Search aria-hidden />{button}</Button>
    </form>
  );
}
