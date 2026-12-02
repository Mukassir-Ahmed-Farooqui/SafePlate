import Link from "next/link";
import { Bell, Braces, Languages, Map as MapIcon, MessageSquareReply, UtensilsCrossed } from "lucide-react";
import type { LandingDict } from "@/lib/i18n/landing";

/** Six things the product does, laid out as a ruled register rather than a deck of floating cards. */
export function Features({ l }: { l: LandingDict }) {
  const items = [
    { href: "/map", icon: MapIcon, title: l.fMap, body: l.fMapBody },
    { href: "/caterers", icon: UtensilsCrossed, title: l.fCaterers, body: l.fCaterersBody },
    { href: "/alerts", icon: Bell, title: l.fAlerts, body: l.fAlertsBody },
    { href: "/owner", icon: MessageSquareReply, title: l.fReplies, body: l.fRepliesBody },
    { href: "/api-docs", icon: Braces, title: l.fApi, body: l.fApiBody },
    { href: "/methodology", icon: Languages, title: l.fLanguages, body: l.fLanguagesBody },
  ];
  return (
    <section aria-labelledby="features-h" className="container py-12">
      <h2 id="features-h" className="text-2xl font-bold">{l.featuresTitle}</h2>
      <ul className="mt-6 grid border-t sm:grid-cols-2 lg:grid-cols-3">
        {items.map(({ href, icon: Icon, title, body }) => (
          <li key={href} className="border-b sm:[&:nth-child(odd)]:border-e lg:[&:nth-child(odd)]:border-e-0 lg:[&:not(:nth-child(3n))]:border-e">
            <Link href={href} className="group flex h-full gap-4 p-5 hover:bg-accent/60 focus-visible:bg-accent/60">
              <Icon className="mt-0.5 size-6 shrink-0 text-primary" aria-hidden />
              <span>
                <span className="block font-semibold group-hover:underline group-hover:underline-offset-4">{title}</span>
                <span className="mt-1 block text-sm text-muted-foreground">{body}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
