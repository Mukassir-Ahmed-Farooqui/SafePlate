import type { Metadata } from "next";
import { ProsePage, TranslatedSummary } from "@/components/prose/prose-page";
import { getDict, getLocale } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n/format";
import { formatDate } from "@/lib/utils";
import { SEVERITY, TRUST_WEIGHT, CORRECTIVE_RECOVERY } from "@/lib/scoring/constants";
import { DICTIONARIES } from "@/lib/i18n/dictionaries";
import type { ViolationCategory } from "@/lib/types";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDict()).methodology };
}

/** The full English text; the authoritative version in every language. */
function FullText() {
  return (
    <>
      <p>Every piece of evidence about a restaurant is a <strong>signal</strong>. Each signal has a category, a date, a trust tier and at least one source you can open. The score starts at 100 and loses points for each signal:</p>
      <p className="rounded border bg-surface p-4 text-center font-semibold">score = 100 − Σ severity × trust weight × e<sup>−days/90</sup> × (1 − corrective recovery)</p>
      <h2>Severity</h2>
      <table><thead><tr><th>Finding</th><th>Severity</th></tr></thead><tbody>
        {(Object.keys(SEVERITY) as ViolationCategory[]).map((k) => <tr key={k}><td>{DICTIONARIES.en.common.cat[k]}</td><td className="tabular">{SEVERITY[k]}</td></tr>)}
      </tbody></table>
      <p>Licence suspension is the regulator&apos;s strongest administrative action, so it weighs most. Where a news report lists an outlet among a group action without itemising its findings, we record only the action (suspension or notice), never violations the source did not attribute to that outlet.</p>
      <h2>Trust tiers</h2>
      <ul>
        <li><strong>Verified, weight {TRUST_WEIGHT.verified}</strong>: an official record. FSSAI, TG SAFE / Commissioner of Food Safety Telangana, a municipal food-safety team, or a SafePlate inspector log, either directly or quoted from an official press note.</li>
        <li><strong>Corroborated, weight {TRUST_WEIGHT.corroborated}</strong>: two or more independent publishers, or a citizen photo whose GPS metadata places it within 200 m of the premises (taken within 14 days).</li>
        <li><strong>Alleged, weight {TRUST_WEIGHT.alleged}</strong>: a single unverified source. Shown for transparency and clearly labelled; it is not a finding of fact.</li>
      </ul>
      <h2>Time decay</h2>
      <p>A signal loses about 63% of its weight after 90 days and 95% after 270 days. Kitchens change; the score should reflect the present.</p>
      <h2>Corrective action</h2>
      <p>Owners can upload proof of a fix. A moderator-reviewed fix recovers {CORRECTIVE_RECOVERY.approved * 100}% of that signal&apos;s deduction; a re-inspection that confirms it recovers {CORRECTIVE_RECOVERY.verified * 100}%. Unreviewed proof recovers nothing.</p>
      <h2>Bands</h2>
      <ul>
        <li>85 and above: good record</li>
        <li>65 to 84: caution</li>
        <li>below 65, or any FSSAI licence suspension in the last 180 days without a later inspection on record: high risk</li>
        <li>no signals at all: no record yet. No record is not a clean record.</li>
      </ul>
      <h2>Outbreak clusters</h2>
      <p>Three or more illness reports within 2 km of each other inside 48 hours raise a cluster alert. Authorities are notified and the public sees a banner. Clusters close automatically 7 days after the last report.</p>
      <h2>Inspect-next ranking</h2>
      <p>For authorities: hygiene deficit (100 − score) + 8 per unverified signal in 30 days (max 40) + 15 per illness report in 7 days (max 45) + 50 if inside an open cluster + 1 per 12 days since the last official record (max 30) + 20 for a live suspension awaiting a compliance check.</p>
      <h2 id="demo">Demo data</h2>
      <p>Names starting with <strong>[Demo]</strong> are fictional. They exist to show how allegations, citizen reports, replies and clusters behave. Every signal against a real, named business comes from the cited public source.</p>
      <h2>Map pins</h2>
      <p>Most sources name a locality, not a street address, so pins for those places mark the locality. Owners can correct their location after claiming the listing.</p>
    </>
  );
}

export default async function Methodology() {
  const [t, locale] = await Promise.all([getDict(), getLocale()]);
  const updated = fmt(t.legal.lastUpdated, { date: formatDate("2026-11-28", locale) });
  if (locale === "en") return <ProsePage title="How the SafePlate score works" updated={updated}><FullText /></ProsePage>;
  return (
    <ProsePage title={t.legal.methodology.title} updated={updated}>
      <TranslatedSummary sections={t.legal.methodology.sections} note={t.legal.summaryNote} fullLabel={t.legal.fullText}
        extra={<><h2>{t.legal.severityTitle}</h2><table><thead><tr><th>{t.legal.colFinding}</th><th>{t.legal.colSeverity}</th></tr></thead><tbody>
          {(Object.keys(SEVERITY) as ViolationCategory[]).map((k) => <tr key={k}><td>{t.common.cat[k]}</td><td className="tabular">{SEVERITY[k]}</td></tr>)}
        </tbody></table></>}>
        <FullText />
      </TranslatedSummary>
    </ProsePage>
  );
}
