"""Fetch and parse RSS: Google News searches plus optional official (Commissioner of Food Safety) feeds."""
from __future__ import annotations

import html
import re
from dataclasses import dataclass
from datetime import date, timedelta, timezone
from email.utils import parsedate_to_datetime
from urllib.parse import parse_qsl, quote_plus, urlencode, urlsplit, urlunsplit

import httpx
from defusedxml import ElementTree

from .config import OFFICIAL_PUBLISHER, Settings

IST = timezone(timedelta(hours=5, minutes=30))
MAX_FEED_BYTES = 2_000_000
USER_AGENT = "SafePlateHyderabad-pipeline/1.0 (+https://github.com/Mukassir-Ahmed-Farooqui)"


@dataclass(frozen=True)
class Article:
    url: str
    title: str
    snippet: str
    publisher: str
    published: date | None
    official: bool


def google_news_url(query: str) -> str:
    return f"https://news.google.com/rss/search?q={quote_plus(query + ' when:7d')}&hl=en-IN&gl=IN&ceid=IN:en"


def normalize_url(url: str) -> str | None:
    """https only; drops the fragment and utm_* tracking params so the same article dedupes to one URL."""
    url = url.strip()
    parts = urlsplit(url)
    if parts.scheme != "https" or not parts.netloc or len(url) > 2000:
        return None
    query = urlencode([(k, v) for k, v in parse_qsl(parts.query, keep_blank_values=True) if not k.lower().startswith("utm_")])
    return urlunsplit(("https", parts.netloc.lower(), parts.path, query, ""))


def is_official_host(url: str, domains: tuple[str, ...]) -> bool:
    host = (urlsplit(url).hostname or "").lower()
    return any(host == d or host.endswith("." + d) for d in domains)


def _text(node, tag: str) -> str:
    child = node.find(tag)
    return (child.text or "").strip() if child is not None and child.text else ""


def _plain(value: str) -> str:
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", html.unescape(value)))).strip()


def _published(value: str) -> date | None:
    try:
        dt = parsedate_to_datetime(value)
    except (TypeError, ValueError):
        return None
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(IST).date()


def parse_rss(xml: bytes, *, official_feed: bool = False, official_domains: tuple[str, ...] = ()) -> list[Article]:
    """Parses RSS 2.0 with defusedxml (no entity expansion / external entities). Bad items are skipped."""
    root = ElementTree.fromstring(xml)
    out: list[Article] = []
    for item in root.iter("item"):
        url = normalize_url(_text(item, "link"))
        title = _plain(_text(item, "title"))
        if not url or not title:
            continue
        source = item.find("source")
        publisher = (source.text or "").strip() if source is not None and source.text else ""
        official = official_feed and is_official_host(url, official_domains)
        if official:
            publisher = OFFICIAL_PUBLISHER
        if not publisher:
            publisher = urlsplit(url).hostname or "unknown"
        # Google News titles end with " - Publisher"; drop it so the LLM sees only the headline.
        if publisher and title.endswith(" - " + publisher):
            title = title[: -len(publisher) - 3].strip()
        out.append(Article(
            url=url, title=title[:400], snippet=_plain(_text(item, "description"))[:1500],
            publisher=publisher[:160], published=_published(_text(item, "pubDate")), official=official,
        ))
    return out


def fetch(client: httpx.Client, url: str) -> bytes:
    if not url.startswith("https://"):
        raise ValueError(f"refusing non-https feed: {url}")
    with client.stream("GET", url, headers={"user-agent": USER_AGENT}, timeout=20, follow_redirects=True) as res:
        res.raise_for_status()
        if not str(res.url).startswith("https://"):
            raise ValueError("feed redirected off https")
        body = bytearray()
        for chunk in res.iter_bytes():
            body.extend(chunk)
            if len(body) > MAX_FEED_BYTES:
                raise ValueError(f"feed larger than {MAX_FEED_BYTES} bytes: {url}")
    return bytes(body)


def collect(client: httpx.Client, settings: Settings, today: date, errors: list[str]) -> list[Article]:
    """All feeds, newest first, deduped by URL, limited to the lookback window. Feed errors are recorded, not fatal."""
    feeds = [(google_news_url(q), False) for q in settings.queries] + [(u, True) for u in settings.official_feeds]
    seen: dict[str, Article] = {}
    oldest = today - timedelta(days=settings.lookback_days)
    for url, official in feeds:
        try:
            articles = parse_rss(fetch(client, url), official_feed=official, official_domains=settings.official_domains)
        except Exception as exc:  # one broken feed must not stop the others
            errors.append(f"feed {url}: {type(exc).__name__}: {exc}"[:300])
            continue
        for a in articles:
            if a.published and a.published < oldest:
                continue
            prev = seen.get(a.url)
            if prev is None or (a.official and not prev.official):
                seen[a.url] = a
    return sorted(seen.values(), key=lambda a: (a.official, a.published or date.min), reverse=True)

