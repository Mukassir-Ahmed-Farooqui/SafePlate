import { describe, expect, it } from "vitest";
import { buildRss, digestItem, xmlEscape } from "@/lib/feed/rss";
import type { FeedSignal } from "@/lib/data/models";

const s: FeedSignal = {
  id: "abc", restaurant_id: "r", category: "licence_suspended", trust_tier: "corroborated", observed_on: "2026-12-01",
  summary: "FSSAI licence suspended by TG SAFE <& co>.", status: "active", authority: null, hygiene_score_pct: null, is_demo: false,
  sources: [{ id: "s1", kind: "news", publisher: "The Hindu", url: "https://www.thehindu.com/a?b=1&c=2", title: "t", published_at: null }],
  corrective: null, responses: [], restaurant: { slug: "nimrah-cafe-bakery-charminar", name: "Nimrah Cafe and Bakery", area: "Charminar", area_slug: "charminar" },
};
const site = "https://safeplate-hyderabad.vercel.app";

describe("xmlEscape", () => {
  it("escapes markup and drops forbidden control characters", () => {
    expect(xmlEscape(`<a href="x">'&'</a>\u0001`)).toBe("&lt;a href=&quot;x&quot;&gt;&apos;&amp;&apos;&lt;/a&gt;");
  });
});

describe("digestItem", () => {
  it("links the profile and keeps the sources", () => {
    const d = digestItem(s, site);
    expect(d.restaurant.url).toBe(`${site}/r/nimrah-cafe-bakery-charminar`);
    expect(d.sources).toEqual([{ publisher: "The Hindu", url: "https://www.thehindu.com/a?b=1&c=2" }]);
    expect(d.category_label).toBeTruthy();
  });
});

describe("buildRss", () => {
  const xml = buildRss([s], { siteUrl: site, title: "SafePlate", description: "d", selfUrl: `${site}/feed.xml`, now: new Date("2026-12-02T00:00:00Z") });
  it("is RSS 2.0 with one escaped item per finding", () => {
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xml).toContain('<rss version="2.0"');
    expect(xml.match(/<item>/g)).toHaveLength(1);
    expect(xml).toContain("<title>Nimrah Cafe and Bakery (Charminar): ");
    expect(xml).toContain("&lt;&amp; co&gt;");
    expect(xml).toContain("b=1&amp;c=2");
    expect(xml).not.toMatch(/<& co>/);
    expect(xml).toMatch(/<pubDate>\w{3}, 30 Nov 2026 18:30:00 GMT<\/pubDate>/); // midnight IST
  });
});
