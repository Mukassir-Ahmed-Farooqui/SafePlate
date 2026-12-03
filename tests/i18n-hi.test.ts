import { readFileSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DICTIONARIES } from "@/lib/i18n/dictionaries";
import { Providers } from "@/components/layout/providers";
import { ScoreBreakdown } from "@/components/profile/breakdown";
import { SignalTimeline } from "@/components/profile/timeline";
import { demoRepo } from "@/lib/data/demo";

/**
 * Hindi must not fall back to English on the pages translated in this pass. Three layers:
 * the namespaces themselves, a server render of the profile body under `hi`, and a scan of
 * the page sources for English copy that would bypass the dictionary.
 */
const ENGLISH = [
  "Business portal", "Your listings", "Claim a listing", "Respond to this signal", "Submit claim",
  "Sign in with email", "Email me a sign-in link", "Forgot password?", "Create an account", "Reset your password",
  "Choose a new password", "Your account", "Sign-in and security", "Delete my account", "Display name",
  "Report a hygiene problem", "Where did this happen?", "Send report", "Request a correction or takedown",
  "You follow", "Follow a locality", "Candidates", "Your shortlist", "Name or area", "All localities",
  "Clear filters", "Places on record", "How to read a profile", "Average score", "action dates",
  "Score deductions per signal", "Total deduction", "No deductions", "Recorded by", "Citizen reports",
  "Is this your business?", "Claim this listing", "Entrance sticker", "Photo location check",
  "Shown as high risk", "Fix confirmed by re-inspection", "Pest / rodent infestation", "Rotten or spoiled food",
];

const hasEnglish = (text: string) => ENGLISH.filter((s) => text.includes(s));

function leaves(o: unknown): string[] {
  if (typeof o === "string") return [o];
  if (o && typeof o === "object") return Object.values(o).flatMap(leaves);
  return [];
}

describe("Hindi dictionaries", () => {
  const hi = DICTIONARIES.hi;
  const NAMESPACES = ["auth", "acct", "owner", "reportPage", "takedownPage", "alertsPage", "catererPage", "listPage", "mapPage", "areasPage", "repeatPage", "profile", "legal"] as const;

  it.each(NAMESPACES)("%s has no English copy", (ns) => {
    const text = leaves(hi[ns]).join("\n");
    expect(hasEnglish(text)).toEqual([]);
    // Every sentence-like value should be mostly Devanagari, not Latin letters.
    for (const v of leaves(hi[ns])) {
      const latin = (v.replace(/\{\w+\}|FSSAI|FoSCoS|Supabase|Telegram|WhatsApp|DELETE|JPEG|PNG|WebP|PDF|MB|QR|IP|id|DPDP|CC BY|OpenStreetMap|Vercel|Cloudflare Turnstile|Upstash|Resend|TG SAFE|\[Demo\]|\/score|× e$/g, "").match(/[A-Za-z]/g) ?? []).length;
      expect(latin, `${ns}: "${v}"`).toBeLessThanOrEqual(2);
    }
  });

  it("uses Hindi category names", () => {
    expect(hi.common.cat.licence_suspended).not.toBe(DICTIONARIES.en.common.cat.licence_suspended);
    expect(hasEnglish(leaves(hi.common.cat).join("\n"))).toEqual([]);
  });
});

describe("profile body rendered under hi", () => {
  it("renders the timeline and score breakdown without English strings", async () => {
    const r = await demoRepo.getRestaurant("demo-charminar-spice-house");
    expect(r).not.toBeNull();
    const t = DICTIONARIES.hi;
    const html = renderToStaticMarkup(
      createElement(Providers, {
        locale: "hi", dict: t,
        children: [
          createElement(SignalTimeline, { key: "tl", signals: r!.signals, t, locale: "hi" }),
          createElement(ScoreBreakdown, { key: "bd", result: r!.breakdown, t }),
        ],
      }),
    );
    expect(html).toContain(t.breakdown);
    expect(html).toContain(t.profile.col.deduction);
    expect(hasEnglish(html)).toEqual([]);
  });
});

describe("page sources route copy through the dictionary", () => {
  const FILES = [
    "app/owner/page.tsx", "app/owner/owner-actions.tsx", "app/owner/claim-form.tsx",
    "app/account/page.tsx", "app/account/activity.tsx", "app/account/profile-form.tsx", "app/account/security-forms.tsx", "app/account/delete-account.tsx",
    "app/login/page.tsx", "app/login/login-form.tsx", "app/login/password-form.tsx", "app/signup/page.tsx", "app/signup/signup-form.tsx",
    "app/forgot-password/page.tsx", "app/forgot-password/forgot-form.tsx", "app/auth/reset/page.tsx", "components/forms/new-password-form.tsx",
    "app/report/page.tsx", "app/report/report-form.tsx", "app/takedown/page.tsx", "app/takedown/takedown-form.tsx",
    "app/alerts/page.tsx", "app/alerts/alerts-client.tsx", "app/caterers/page.tsx", "app/caterers/checker.tsx",
    "app/restaurants/page.tsx", "app/map/page.tsx", "components/map/map-view.tsx", "app/areas/page.tsx", "app/repeat-offenders/page.tsx",
    "app/r/[slug]/page.tsx", "app/r/[slug]/sticker/page.tsx", "components/profile/timeline.tsx", "components/profile/breakdown.tsx",
  ];
  it.each(FILES)("%s has no hard-coded English UI copy", (f) => {
    const src = readFileSync(path.join(__dirname, "..", "src", f), "utf8");
    expect(hasEnglish(src)).toEqual([]);
    expect(src).not.toMatch(/CATEGORY_LABEL/);
  });
});
