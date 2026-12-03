import type { Metadata } from "next";
import { ProsePage, TranslatedSummary } from "@/components/prose/prose-page";
import { getDict, getLocale } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n/format";
import { formatDate } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDict()).legal.privacy.title };
}

/** The full English text; the authoritative version in every language. */
function FullText() {
  return (
    <>
      <p>This notice explains what personal data SafePlate Hyderabad processes and why, written with the Digital Personal Data Protection Act, 2023 (DPDP Act) in mind. SafePlate is the Data Fiduciary for the data described here.</p>
      <h2>What we collect, and why</h2>
      <table><thead><tr><th>Data</th><th>Purpose</th><th>Kept for</th></tr></thead><tbody>
        <tr><td>Email address (sign-in)</td><td>Account access; alerts you ask for</td><td>Until you delete your account</td></tr>
        <tr><td>Report text and category</td><td>Publishing food-safety evidence after review</td><td>As long as the signal is public; 90 days if rejected</td></tr>
        <tr><td>Photos you upload</td><td>Evidence review; checking the photo was taken at the premises</td><td>Original: 90 days after decision, then deleted. Published copy has all location and camera metadata removed.</td></tr>
        <tr><td>Photo location (EXIF GPS) and device location</td><td>Only to check the report was made at the premises</td><td>Stored to ~100 m precision with the report; never published</td></tr>
        <tr><td>IP address</td><td>Abuse prevention</td><td>Stored only as a salted one-way hash</td></tr>
        <tr><td>Telegram chat id</td><td>Alerts, if you link Telegram</td><td>Until you unlink</td></tr>
      </tbody></table>
      <h2>Consent and notice</h2>
      <p>We ask for consent when you send a report, and you can withdraw it at any time by deleting the report or your account. Withdrawal does not affect official records published by authorities, which we show as public information.</p>
      <h2>What is public</h2>
      <p>Reports appear as &quot;Anonymous&quot; unless you choose to show a name. Moderators can see which account sent a report so we can act on abuse. We never publish email addresses, IPs, raw photos or precise locations.</p>
      <h2>Your rights</h2>
      <ul>
        <li>Access a summary of your personal data and how it is processed</li>
        <li>Correction and erasure of your personal data</li>
        <li>Grievance redressal, and nominating someone to act for you</li>
      </ul>
      <p>Use the <a href="/takedown">correction and takedown form</a>. We acknowledge within 72 hours. If you are not satisfied, you may complain to the Data Protection Board of India.</p>
      <h2>Processors</h2>
      <p>Supabase (database, authentication, storage), Vercel (hosting), Cloudflare Turnstile (bot protection), Upstash (rate limiting), and optionally Resend (email) and Telegram (alerts). OpenStreetMap tiles load from openstreetmap.org.</p>
      <h2>Security</h2>
      <p>Row-level security on every table, private storage for raw evidence, an append-only audit log, encrypted transport (HSTS) and rate limits. See SECURITY.md in the source repository.</p>
      <h2>Children</h2>
      <p>SafePlate is not intended for children under 18 to create accounts.</p>
    </>
  );
}

export default async function Privacy() {
  const [t, locale] = await Promise.all([getDict(), getLocale()]);
  const updated = fmt(t.legal.lastUpdated, { date: formatDate("2026-11-28", locale) });
  if (locale === "en") return <ProsePage title="Privacy notice" updated={updated}><FullText /></ProsePage>;
  return (
    <ProsePage title={t.legal.privacy.title} updated={updated}>
      <TranslatedSummary sections={t.legal.privacy.sections} note={t.legal.summaryNote} fullLabel={t.legal.fullText}>
        <FullText />
      </TranslatedSummary>
    </ProsePage>
  );
}
