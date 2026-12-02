import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { DATE_LOCALE } from "@/lib/i18n/format";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** A date as India reads it ("1 Dec 2026"). `locale` is a UI language (en, hi, te, ur) or any BCP 47 tag. */
export function formatDate(iso: string, locale = "en-IN"): string {
  const d = new Date(iso.length === 10 ? `${iso}T00:00:00Z` : iso);
  const tag = DATE_LOCALE[locale as keyof typeof DATE_LOCALE] ?? locale;
  return d.toLocaleDateString(tag, { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
}

/** Date and time in India time, for logs and queues. */
export function formatDateTime(iso: string, locale = "en-IN"): string {
  const tag = DATE_LOCALE[locale as keyof typeof DATE_LOCALE] ?? locale;
  return new Date(iso).toLocaleString(tag, { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
}

/** Today's calendar date (YYYY-MM-DD) in India time. */
export function todayIST(now = new Date()): string {
  return now.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}

/** Whole calendar days from an ISO date (YYYY-MM-DD) to today, both in India time. Never negative. */
export function istDaysSince(isoDate: string, now = new Date()): number {
  const ms = Date.parse(`${todayIST(now)}T00:00:00Z`) - Date.parse(`${isoDate.slice(0, 10)}T00:00:00Z`);
  return Math.max(0, Math.round(ms / 86_400_000));
}
