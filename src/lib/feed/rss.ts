import type { FeedSignal } from "@/lib/data/models";
import { CATEGORY_LABEL } from "@/lib/scoring/constants";

/** Escapes the five XML special characters; strips control characters XML 1.0 forbids. */
export function xmlEscape(s: string): string {
  return s
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
    .replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c]!);
}

const TIER = { verified: "Verified", corroborated: "Corroborated", alleged: "Alleged" } as const;

/** One digest row: a finding with its outlet, trust tier and source links. Shared by the JSON digest and RSS. */
export function digestItem(s: FeedSignal, siteUrl: string) {
  return {
    id: s.id,
    observed_on: s.observed_on,
    category: s.category,
    category_label: CATEGORY_LABEL[s.category],
    trust_tier: s.trust_tier,
    summary: s.summary,
    is_demo: s.is_demo,
    restaurant: { slug: s.restaurant.slug, name: s.restaurant.name, area: s.restaurant.area, url: `${siteUrl}/r/${s.restaurant.slug}` },
    sources: s.sources.map((x) => ({ publisher: x.publisher, url: x.url })),
  };
}

/** RSS 2.0 document for a list of findings, newest first. */
export function buildRss(signals: FeedSignal[], opts: { siteUrl: string; title: string; description: string; selfUrl: string; now?: Date }): string {
  const items = signals.map((s) => {
    const d = digestItem(s, opts.siteUrl);
    const sources = d.sources.map((x) => `${x.publisher}: ${x.url}`).join("\n");
    const body = `${d.summary}\n\nTrust tier: ${TIER[d.trust_tier]}${sources ? `\nSources:\n${sources}` : ""}`;
    return [
      "<item>",
      `<title>${xmlEscape(`${d.restaurant.name} (${d.restaurant.area}): ${d.category_label}`)}</title>`,
      `<link>${xmlEscape(d.restaurant.url)}</link>`,
      `<guid isPermaLink="false">safeplate-signal-${xmlEscape(d.id)}</guid>`,
      `<pubDate>${new Date(`${d.observed_on}T00:00:00+05:30`).toUTCString()}</pubDate>`,
      `<category>${xmlEscape(d.category_label)}</category>`,
      `<description>${xmlEscape(body)}</description>`,
      "</item>",
    ].join("");
  });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>',
    `<title>${xmlEscape(opts.title)}</title>`,
    `<link>${xmlEscape(opts.siteUrl)}</link>`,
    `<description>${xmlEscape(opts.description)}</description>`,
    "<language>en-IN</language>",
    `<lastBuildDate>${(opts.now ?? new Date()).toUTCString()}</lastBuildDate>`,
    `<atom:link href="${xmlEscape(opts.selfUrl)}" rel="self" type="application/rss+xml"/>`,
    ...items,
    "</channel></rss>",
  ].join("\n");
}
