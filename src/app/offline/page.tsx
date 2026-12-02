import { OfflineNotice } from "./offline-notice";

export const metadata = { title: "Offline" };
export const dynamic = "force-static";

/** Pre-rendered once for the service worker, so the language is picked in the browser from the locale cookie. */
export default function Offline() {
  return <OfflineNotice />;
}
