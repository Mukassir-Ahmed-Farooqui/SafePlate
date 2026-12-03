import type { Metadata } from "next";
import { repo } from "@/lib/data";
import { getDict } from "@/lib/i18n/server";
import { CatererChecker } from "./checker";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDict()).catererPage.metaTitle };
}

export default async function CaterersPage() {
  const [t, { rows }] = await Promise.all([getDict(), repo.listRestaurants({ limit: 500 })]);
  return (
    <div className="container py-8">
      <h1 className="text-3xl font-bold">{t.caterers}</h1>
      <p className="mt-2 max-w-prose text-muted-foreground">{t.catererPage.lead}</p>
      <CatererChecker all={rows} />
    </div>
  );
}
