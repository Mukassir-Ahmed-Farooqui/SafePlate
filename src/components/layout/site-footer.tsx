import Link from "next/link";
import type { Dict } from "@/lib/i18n/dictionaries";

export function SiteFooter({ t }: { t: Dict }) {
  const links = [
    { href: "/map", label: t.map },
    { href: "/restaurants", label: t.restaurants },
    { href: "/areas", label: t.areas },
    { href: "/methodology", label: t.methodology },
    { href: "/api-docs", label: t.openData },
    { href: "/privacy", label: t.privacy },
    { href: "/terms", label: t.terms },
    { href: "/takedown", label: t.takedown },
  ];
  return (
    <footer className="no-print mt-16 border-t">
      <div className="container grid gap-6 py-10 md:grid-cols-[2fr_1fr]">
        <div className="max-w-prose space-y-2 text-sm text-muted-foreground">
          <p>
            SafePlate Hyderabad brings together official food-safety records, news reports and citizen evidence. Verified signals come
            from public inspection records; alleged signals are unproven claims and are labelled as such. Nothing here is a finding by
            SafePlate itself.
          </p>
          <p>Built for the MJCET IEEE SMC UrbanTech challenge (problem 1703). Map data © OpenStreetMap contributors.</p>
        </div>
        <nav aria-label="Footer" className="flex flex-col gap-2 text-sm">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="underline-offset-4 hover:underline">{l.label}</Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
