import type { Metadata } from "next";
import { repo } from "@/lib/data";
import { getDict } from "@/lib/i18n/server";
import { CatererChecker } from "./checker";

export const metadata: Metadata = { title: "Caterer checker for functions" };

export default async function CaterersPage() {
  const [t, { rows }] = await Promise.all([getDict(), repo.listRestaurants({ limit: 500 })]);
  return (
    <div className="container py-8">
      <h1 className="text-3xl font-bold">{t.caterers}</h1>
      <p className="mt-2 max-w-prose text-muted-foreground">
        Planning a wedding, nikah, puja or office lunch? Shortlist caterers and restaurants by their hygiene record, compare them side by
        side and print the list for the family. Your shortlist stays on this device.
      </p>
      <CatererChecker all={rows} />
    </div>
  );
}
