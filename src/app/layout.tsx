import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { GeistSans } from "geist/font/sans";
import { Noto_Sans_Arabic, Noto_Sans_Devanagari, Noto_Sans_Telugu } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/layout/providers";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { DemoBanner } from "@/components/layout/banners";
import { PwaRegister } from "@/components/pwa-register";
import { isDemoMode, publicEnv } from "@/lib/env";
import { getLocale } from "@/lib/i18n/server";
import { DICTIONARIES, RTL } from "@/lib/i18n/dictionaries";
import { getSessionUser } from "@/lib/supabase/server";

// Script fallbacks for Hindi, Telugu and Urdu. Self-hosted by next/font; unicode-range means a browser
// only downloads a file when that script actually appears on the page.
const devanagari = Noto_Sans_Devanagari({ subsets: ["devanagari"], variable: "--font-deva", preload: false, display: "swap" });
const telugu = Noto_Sans_Telugu({ subsets: ["telugu"], variable: "--font-telu", preload: false, display: "swap" });
const arabic = Noto_Sans_Arabic({ subsets: ["arabic"], variable: "--font-arab", preload: false, display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(publicEnv.NEXT_PUBLIC_SITE_URL),
  title: { default: "SafePlate Hyderabad — food hygiene, out in the open", template: "%s · SafePlate Hyderabad" },
  description:
    "Live food hygiene profiles for Hyderabad restaurants: official inspections, news and citizen evidence, with verified findings kept apart from allegations.",
  applicationName: "SafePlate Hyderabad",
  alternates: { types: { "application/rss+xml": [{ url: "/feed.xml", title: "SafePlate Hyderabad findings" }] } },
  appleWebApp: { capable: true, title: "SafePlate", statusBarStyle: "default" },
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F5F7F6" },
    { media: "(prefers-color-scheme: dark)", color: "#0F1A20" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const locale = await getLocale();
  const t = DICTIONARIES[locale];
  const user = await getSessionUser().catch(() => null);
  return (
    <html lang={locale} dir={RTL[locale] ? "rtl" : "ltr"} className={`${GeistSans.variable} ${devanagari.variable} ${telugu.variable} ${arabic.variable}`} suppressHydrationWarning>
      <body className="min-h-dvh font-sans">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-2 focus:z-[1100] focus:rounded focus:bg-surface focus:px-3 focus:py-2 focus:shadow">
          {t.common.skipToContent}
        </a>
        <Providers locale={locale} dict={t} nonce={nonce}>
          {isDemoMode && <DemoBanner t={t} />}
          <SiteHeader t={t} role={user?.role ?? null} signedIn={!!user} />
          <main id="main" tabIndex={-1} className="focus:outline-none">{children}</main>
          <SiteFooter t={t} />
          <PwaRegister />
        </Providers>
      </body>
    </html>
  );
}
