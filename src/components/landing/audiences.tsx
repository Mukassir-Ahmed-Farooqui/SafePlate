import Link from "next/link";
import { ClipboardCheck, Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { LandingDict } from "@/lib/i18n/landing";

/** The two professional audiences, side by side. */
export function Audiences({ l }: { l: LandingDict }) {
  const blocks = [
    { id: "owners-h", icon: Store, title: l.ownersTitle, body: l.ownersBody, cta: l.ownersCta, href: "/owner" },
    { id: "inspectors-h", icon: ClipboardCheck, title: l.inspectorsTitle, body: l.inspectorsBody, cta: l.inspectorsCta, href: "/inspector" },
  ];
  return (
    <div className="border-y bg-surface">
      <div className="container grid gap-10 py-12 md:grid-cols-2">
        {blocks.map(({ id, icon: Icon, title, body, cta, href }) => (
          <section key={id} aria-labelledby={id} className="space-y-3">
            <Icon className="size-8 text-primary" aria-hidden />
            <h2 id={id} className="text-2xl font-bold">{title}</h2>
            <p className="max-w-prose text-muted-foreground">{body}</p>
            <Button asChild variant="outline"><Link href={href}>{cta}</Link></Button>
          </section>
        ))}
      </div>
    </div>
  );
}
