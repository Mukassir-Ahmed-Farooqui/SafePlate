import Link from "next/link";
import { SearchX } from "lucide-react";
import { EmptyState } from "@/components/ui/states";
import { Button } from "@/components/ui/button";
import { getDict } from "@/lib/i18n/server";

export default async function NotFound() {
  const t = await getDict();
  return (
    <div className="container py-12">
      <EmptyState icon={SearchX} title={t.common.notFoundTitle} action={<Button asChild><Link href="/restaurants">{t.common.searchRestaurants}</Link></Button>}>
        {t.common.notFoundBody}
      </EmptyState>
    </div>
  );
}
