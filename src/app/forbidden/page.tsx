import Link from "next/link";
import { ShieldX } from "lucide-react";
import { EmptyState } from "@/components/ui/states";
import { Button } from "@/components/ui/button";
import { getDict } from "@/lib/i18n/server";

export async function generateMetadata() {
  return { title: (await getDict()).common.forbiddenTitle, robots: { index: false } };
}

export default async function Forbidden() {
  const t = await getDict();
  return (
    <div className="container py-12">
      <EmptyState icon={ShieldX} title={t.common.forbiddenTitle} action={<Button asChild variant="outline"><Link href="/">{t.common.backToMap}</Link></Button>}>
        {t.common.forbiddenBody}
      </EmptyState>
    </div>
  );
}
