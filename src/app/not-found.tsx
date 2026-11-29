import Link from "next/link";
import { SearchX } from "lucide-react";
import { EmptyState } from "@/components/ui/states";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="container py-12">
      <EmptyState icon={SearchX} title="We couldn't find that page" action={<Button asChild><Link href="/restaurants">Search restaurants</Link></Button>}>
        The restaurant may have been renamed or merged with another listing.
      </EmptyState>
    </div>
  );
}
