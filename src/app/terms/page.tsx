import type { Metadata } from "next";
import { ProsePage, TranslatedSummary } from "@/components/prose/prose-page";
import { getDict, getLocale } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n/format";
import { formatDate } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDict()).legal.terms.title };
}

/** The full English text; the authoritative version in every language. */
function FullText() {
  return (
    <>
      <h2>What SafePlate is</h2>
      <p>SafePlate compiles publicly available food-safety information about Hyderabad eateries: official inspection records and press notes, news reports, and reviewed citizen reports. We do not inspect premises ourselves, except where a registered inspector logs an inspection through the inspector portal.</p>
      <h2>Disclaimer on accuracy and defamation</h2>
      <ul>
        <li><strong>Verified</strong> signals reproduce what an authority or its press note states, with a link to the source. They describe the situation on the date shown, not today.</li>
        <li><strong>Alleged</strong> signals are unproven claims from a single source. They are not statements of fact by SafePlate, and they carry little weight in the score.</li>
        <li>The score is an automated summary of the listed evidence using the published method. It is an opinion based on disclosed facts, not a certification, licence or legal finding.</li>
        <li>Businesses have a right of reply on every signal and can appeal. Upheld appeals remove the signal from public view and from the score.</li>
      </ul>
      <h2>Your reports</h2>
      <p>Report only what you saw or experienced, in good faith. Do not include other people&apos;s faces, names or personal details. Do not report to harass a business or competitor. We remove reports that break these rules and may suspend accounts. Knowingly false statements can carry legal liability under Indian law.</p>
      <h2>Open data</h2>
      <p>The compiled dataset is available under CC BY 4.0. Source articles remain the property of their publishers; we link to them and quote only short factual extracts.</p>
      <h2>Liability</h2>
      <p>Information is provided as is. Always use your own judgment when choosing where to eat or which caterer to hire. In an emergency or suspected food poisoning, seek medical help and report to the Commissioner of Food Safety, Telangana.</p>
      <h2>Contact</h2>
      <p>Grievances and corrections: use the <a href="/takedown">correction form</a>.</p>
    </>
  );
}

export default async function Terms() {
  const [t, locale] = await Promise.all([getDict(), getLocale()]);
  const updated = fmt(t.legal.lastUpdated, { date: formatDate("2026-11-28", locale) });
  if (locale === "en") return <ProsePage title="Terms of use and disclaimer" updated={updated}><FullText /></ProsePage>;
  return (
    <ProsePage title={t.legal.terms.title} updated={updated}>
      <TranslatedSummary sections={t.legal.terms.sections} note={t.legal.summaryNote} fullLabel={t.legal.fullText}>
        <FullText />
      </TranslatedSummary>
    </ProsePage>
  );
}
