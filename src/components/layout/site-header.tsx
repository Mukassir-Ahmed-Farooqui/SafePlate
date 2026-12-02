import Link from "next/link";
import { Menu, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import type { Dict } from "@/lib/i18n/dictionaries";
import type { AppRole } from "@/lib/types";
import { sealSvg } from "@/components/seal";
import { LocaleSwitcher, ThemeToggle } from "./header-controls";

export function SiteHeader({ t, role, signedIn }: { t: Dict; role: AppRole | null; signedIn: boolean }) {
  const primary = [
    { href: "/map", label: t.map },
    { href: "/restaurants", label: t.restaurants },
    { href: "/caterers", label: t.caterers },
    { href: "/repeat-offenders", label: t.repeatOffenders },
    { href: "/methodology", label: t.methodology },
  ];
  const portals = [
    ...(role === "owner" || role === "admin" || role === "citizen" || !role ? [{ href: "/owner", label: t.owners }] : []),
    ...(role === "inspector" || role === "admin" ? [{ href: "/inspector", label: t.inspectors }] : []),
    ...(role === "moderator" || role === "admin" ? [{ href: "/admin", label: t.moderation }] : []),
    ...(signedIn ? [{ href: "/alerts", label: t.alerts }, { href: "/account", label: t.account }] : []),
  ];
  return (
    <header className="sticky top-0 z-[900] border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/85">
      <div className="container flex h-16 items-center gap-4">
        <Link href="/" className="flex items-center gap-2 font-bold tracking-tight" aria-label={t.common.homeLabel}>
          <span aria-hidden dangerouslySetInnerHTML={{ __html: sealSvg(92, "good", 32) }} />
          <span className="text-lg">SafePlate<span className="hidden font-normal text-muted-foreground sm:inline"> Hyderabad</span></span>
        </Link>
        <nav aria-label={t.common.mainNav} className="ms-4 hidden items-center gap-1 lg:flex">
          {primary.map((l) => (
            <Link key={l.href} href={l.href} className="rounded px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-foreground">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="ms-auto flex items-center gap-1">
          <Button asChild size="sm" className="hidden sm:inline-flex">
            <Link href="/report"><TriangleAlert aria-hidden />{t.report}</Link>
          </Button>
          <LocaleSwitcher />
          <ThemeToggle />
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="ghost" size="icon" aria-label={t.common.openMenu}><Menu aria-hidden /></Button>
            </DialogTrigger>
            <DialogContent className="left-auto right-0 top-0 h-dvh max-h-dvh w-80 max-w-[90vw] translate-x-0 translate-y-0 rounded-none">
              <DialogTitle>{t.common.menu}</DialogTitle>
              <nav aria-label={t.common.fullNav} className="flex flex-col">
                {[...primary, { href: "/areas", label: t.areas }, { href: "/report", label: t.report }, ...portals].map((l) => (
                  <Link key={l.href} href={l.href} className="border-b py-3 text-base font-medium hover:text-primary">{l.label}</Link>
                ))}
                {signedIn ? (
                  <form action="/auth/signout" method="post" className="pt-3">
                    <Button type="submit" variant="outline" className="w-full">{t.signOut}</Button>
                  </form>
                ) : (
                  <div className="mt-4 grid gap-2">
                    <Button asChild><Link href="/login">{t.signIn}</Link></Button>
                    <Button asChild variant="outline"><Link href="/signup">{t.signUp}</Link></Button>
                  </div>
                )}
              </nav>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </header>
  );
}
