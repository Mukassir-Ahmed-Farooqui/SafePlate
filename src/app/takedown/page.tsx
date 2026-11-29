import type { Metadata } from "next";
import { TakedownForm } from "./takedown-form";

export const metadata: Metadata = { title: "Request a correction or takedown" };

export default function TakedownPage() {
  return (
    <div className="container max-w-3xl py-8">
      <h1 className="text-3xl font-bold">Request a correction or takedown</h1>
      <div className="mt-3 max-w-prose space-y-2 text-muted-foreground">
        <p>Use this form if something on SafePlate is inaccurate, identifies you, or should be removed. Business owners can also appeal individual signals from the business portal, which is faster.</p>
        <p>We acknowledge within 72 hours and decide within 15 days. Content under review stays visible with an &quot;under appeal&quot; label unless it exposes personal data, which we hide immediately.</p>
      </div>
      <TakedownForm />
    </div>
  );
}
