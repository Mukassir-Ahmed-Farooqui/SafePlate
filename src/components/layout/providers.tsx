"use client";
import { createContext, useContext } from "react";
import { ThemeProvider } from "next-themes";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { Dict, Locale } from "@/lib/i18n/dictionaries";

const I18n = createContext<{ locale: Locale; t: Dict } | null>(null);

export function useI18n() {
  const v = useContext(I18n);
  if (!v) throw new Error("useI18n outside provider");
  return v;
}

export function Providers({ children, locale, dict, nonce }: { children: React.ReactNode; locale: Locale; dict: Dict; nonce?: string }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange nonce={nonce}>
      <TooltipProvider delayDuration={300}>
        <I18n.Provider value={{ locale, t: dict }}>{children}</I18n.Provider>
      </TooltipProvider>
    </ThemeProvider>
  );
}
