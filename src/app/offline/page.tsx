import { WifiOff } from "lucide-react";
import { EmptyState } from "@/components/ui/states";

export const metadata = { title: "Offline" };
export const dynamic = "force-static";

export default function Offline() {
  return (
    <div className="container py-12">
      <EmptyState icon={WifiOff} title="You're offline">Scores need a connection to stay current. Reconnect and reload this page.</EmptyState>
    </div>
  );
}
