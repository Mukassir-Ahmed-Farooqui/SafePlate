import type { Metadata } from "next";
import { requireRole } from "@/lib/auth/guard";
import { repo } from "@/lib/data";
import { FieldForm } from "./field-form";

export const metadata: Metadata = { title: "Field mode", robots: { index: false } };

export default async function FieldPage() {
  const user = await requireRole(["inspector", "admin"], "/inspector/field");
  const { rows } = await repo.listRestaurants({ limit: 500 });
  return (
    <div className="container max-w-2xl py-6">
      <h1 className="text-2xl font-bold">Field mode</h1>
      <p className="mt-1 text-muted-foreground">Log what you found. Each finding becomes a Verified signal on the public profile immediately.</p>
      <FieldForm options={rows.map((r) => ({ id: r.id, label: `${r.name}, ${r.area}` })).sort((a, b) => a.label.localeCompare(b.label))} demo={user === "demo"} />
    </div>
  );
}
