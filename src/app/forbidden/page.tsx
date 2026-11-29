import Link from "next/link";
import { ShieldX } from "lucide-react";
import { EmptyState } from "@/components/ui/states";
import { Button } from "@/components/ui/button";

export const metadata = { title: "No access", robots: { index: false } };

export default function Forbidden() {
  return (
    <div className="container py-12">
      <EmptyState icon={ShieldX} title="Your account can't open this page" action={<Button asChild variant="outline"><Link href="/">Back to the map</Link></Button>}>
        This area is for food safety staff or verified business owners. If you need access, ask an administrator to update your role.
      </EmptyState>
    </div>
  );
}
