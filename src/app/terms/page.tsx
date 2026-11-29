import type { Metadata } from "next";
import { ProsePage } from "@/components/prose/prose-page";

export const metadata: Metadata = { title: "Terms and disclaimer" };

export default function Terms() {
  return (
    <ProsePage title="Terms of use and disclaimer" updated="28 Nov 2026">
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
    </ProsePage>
  );
}
