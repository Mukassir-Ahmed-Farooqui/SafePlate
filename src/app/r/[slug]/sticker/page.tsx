import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { repo } from "@/lib/data";
import { profileUrl, qrSvg } from "@/lib/server/qr";
import { PrintButton } from "./print-button";

export const metadata: Metadata = { title: "Entrance sticker", robots: { index: false } };

/**
 * Printable entrance sticker. It deliberately prints NO score: a printed number goes stale, so the
 * sticker points diners to the live record instead.
 */
export default async function StickerPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!/^[a-z0-9-]{2,120}$/.test(slug)) notFound();
  const r = await repo.getRestaurant(slug);
  if (!r) notFound();
  const svg = await qrSvg(r.slug);
  const url = profileUrl(r.slug);
  return (
    <div className="container py-8">
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Entrance sticker</h1>
          <p className="text-muted-foreground">Print on A6 or larger and place where diners can scan it before ordering.</p>
        </div>
        <PrintButton />
      </div>
      <article className="mx-auto w-full max-w-[105mm] border-[3px] border-[#123E5C] bg-white p-6 text-[#14212B]" aria-label="Printable sticker">
        <p className="text-sm font-semibold text-[#123E5C]">SafePlate Hyderabad</p>
        <h2 className="mt-1 text-2xl font-bold leading-tight">{r.name}</h2>
        <p className="text-sm">{r.area}</p>
        <div className="my-4 aspect-square w-full" dangerouslySetInnerHTML={{ __html: svg }} />
        <p className="text-lg font-bold leading-snug">Scan for today&apos;s hygiene record</p>
        <p className="text-sm">Official inspections, reports and the owner&apos;s responses, updated continuously.</p>
        <p className="mt-3 break-all text-xs">{url}</p>
      </article>
    </div>
  );
}
