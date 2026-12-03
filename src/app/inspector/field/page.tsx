import type { Metadata } from "next";
import { requireRole } from "@/lib/auth/guard";
import { repo } from "@/lib/data";
import { FieldForm } from "./field-form";
import { getDict } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDict()).field.title, robots: { index: false } };
}

export default async function FieldPage() {
  const user = await requireRole(["inspector", "admin"], "/inspector/field");
  const [{ rows }, t] = await Promise.all([repo.listRestaurants({ limit: 500 }), getDict()]);
  return (
    <div className="container max-w-2xl py-6">
      <h1 className="text-2xl font-bold">{t.field.title}</h1>
      <p className="mt-1 text-muted-foreground">{t.field.lead}</p>
      <FieldForm options={rows.map((r) => ({ id: r.id, label: `${r.name}, ${r.area}` })).sort((a, b) => a.label.localeCompare(b.label))} demo={user === "demo"} />
    </div>
  );
}
