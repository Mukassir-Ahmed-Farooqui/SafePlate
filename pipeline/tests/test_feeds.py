from datetime import date

import httpx
import pytest
from defusedxml import EntitiesForbidden

from safeplate_pipeline.config import DEFAULT_OFFICIAL_DOMAINS, OFFICIAL_PUBLISHER
from safeplate_pipeline.feeds import collect, is_official_host, normalize_url, parse_rss

from .conftest import TODAY, fixture_bytes, make_settings, router


def test_parse_google_news_strips_publisher_and_drops_http_links():
    items = parse_rss(fixture_bytes("google_news.xml"))
    assert [a.title for a in items][0] == "Cockroaches found in kitchen of Shah Ghouse hotel in Gachibowli"
    assert items[0].publisher == "Deccan Chronicle"
    assert items[0].url == "https://news.google.com/rss/articles/CBMiAAA111?oc=5"  # utm_* removed
    assert items[0].published == date(2026, 11, 27)
    assert all(a.url.startswith("https://") for a in items)
    assert not any(a.official for a in items)


def test_news_is_never_official_even_from_an_official_feed_flag():
    items = parse_rss(fixture_bytes("google_news.xml"), official_feed=True, official_domains=DEFAULT_OFFICIAL_DOMAINS)
    assert not any(a.official for a in items)


def test_official_feed_requires_government_domain():
    items = parse_rss(fixture_bytes("official.xml"), official_feed=True, official_domains=DEFAULT_OFFICIAL_DOMAINS)
    by_url = {a.url: a for a in items}
    gov = by_url["https://foodsafety.telangana.gov.in/press/2026-11-28-tulips"]
    assert gov.official and gov.publisher == OFFICIAL_PUBLISHER
    assert not by_url["https://blog.example.com/copy-of-release"].official


@pytest.mark.parametrize("host,ok", [
    ("https://foodsafety.telangana.gov.in/x", True),
    ("https://telangana.gov.in/x", True),
    ("https://telangana.gov.in.evil.example/x", False),
    ("https://eviltelangana.gov.in/x", False),
])
def test_official_host_suffix_match(host, ok):
    assert is_official_host(host, DEFAULT_OFFICIAL_DOMAINS) is ok


def test_normalize_url_rejects_non_https():
    assert normalize_url("http://example.com/a") is None
    assert normalize_url("javascript:alert(1)") is None
    assert normalize_url("https://Example.com/a#frag") == "https://example.com/a"


def test_entity_expansion_is_refused():
    with pytest.raises(EntitiesForbidden):
        parse_rss(fixture_bytes("bomb.xml"))


def test_collect_dedupes_filters_lookback_and_survives_a_broken_feed():
    official = "https://foodsafety.telangana.gov.in/rss.xml"
    broken = "https://ghmc.gov.in/broken.xml"
    rss = {"google": fixture_bytes("google_news.xml"), official: fixture_bytes("official.xml"), broken: b"<not xml"}
    settings = make_settings(official_feeds=(official, broken))
    errors: list[str] = []
    with httpx.Client(transport=httpx.MockTransport(router(rss=rss))) as client:
        articles = collect(client, settings, TODAY, errors)
    urls = [a.url for a in articles]
    assert len(urls) == len(set(urls))
    assert "https://news.google.com/rss/articles/CBMiOLD000?oc=5" not in urls  # older than 7 days
    assert articles[0].official  # official items sort first
    assert len(errors) == 1 and broken in errors[0]
