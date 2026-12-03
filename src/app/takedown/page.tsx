import type { Metadata } from "next";
import { TakedownForm } from "./takedown-form";
import { getDict } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDict()).takedownPage.title };
}

export default async function TakedownPage() {
  const p = (await getDict()).takedownPage;
  return (
    <div className="container max-w-3xl py-8">
      <h1 className="text-3xl font-bold">{p.title}</h1>
      <div className="mt-3 max-w-prose space-y-2 text-muted-foreground">
        <p>{p.p1}</p>
        <p>{p.p2}</p>
      </div>
      <TakedownForm />
    </div>
  );
}
