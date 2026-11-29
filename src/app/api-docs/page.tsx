import type { Metadata } from "next";
import { ProsePage } from "@/components/prose/prose-page";

export const metadata: Metadata = { title: "Open data API" };

export default function ApiDocs() {
  return (
    <ProsePage title="Open data API" updated="28 Nov 2026">
      <p>Read-only JSON, no key needed. CORS is open. Limit: 60 requests per minute per IP (HTTP 429 beyond that). Responses are cached for 5 minutes. Please credit &quot;SafePlate Hyderabad&quot; and link to the restaurant page.</p>
      <h2>List restaurants</h2>
      <p><code>GET /api/v1/restaurants</code></p>
      <table><thead><tr><th>Parameter</th><th>Meaning</th></tr></thead><tbody>
        <tr><td><code>q</code></td><td>Name contains (max 80 chars)</td></tr>
        <tr><td><code>area</code></td><td>Locality slug, e.g. <code>gachibowli</code></td></tr>
        <tr><td><code>min_score</code>, <code>max_score</code></td><td>0 to 100</td></tr>
        <tr><td><code>caterer</code></td><td><code>true</code> or <code>false</code></td></tr>
        <tr><td><code>limit</code>, <code>offset</code></td><td>Paging; limit 1 to 100, default 50</td></tr>
      </tbody></table>
      <pre className="overflow-x-auto rounded border bg-surface p-4 text-sm">{`curl "https://<your-domain>/api/v1/restaurants?area=gachibowli&max_score=80"

{ "data": [ { "id": "…", "slug": "…", "name": "…", "area": "Gachibowli",
    "lat": 17.44, "lng": 78.35, "location_precision": "locality",
    "score": 72.4, "band": "caution", "active_suspension": false,
    "signal_count": 3, "last_official_on": "2026-09-26", "is_demo": false } ],
  "meta": { "total": 12, "limit": 50, "offset": 0, "licence": "…" } }`}</pre>
      <h2>One restaurant</h2>
      <p><code>GET /api/v1/restaurants/&#123;id or slug&#125;</code> returns the profile, the score breakdown row by row, and every public signal with its trust tier, sources, owner replies and corrective action.</p>
      <h2>Open illness clusters</h2>
      <p><code>GET /api/v1/outbreaks</code> returns open clusters with the restaurants involved and the time window. No personal data is ever exposed.</p>
      <h2>Errors</h2>
      <p>Errors return <code>{`{ "error": "message" }`}</code> with a 4xx status. Validation errors also list the offending fields. Server errors return a reference id only.</p>
      <h2>What is not in the API</h2>
      <p>Reporter identities, raw photos, IP data and unapproved reports are never exposed. Approved citizen reports appear only as signals.</p>
    </ProsePage>
  );
}
