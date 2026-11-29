import json
from datetime import date

import httpx
import pytest

from safeplate_pipeline.extract import ExtractionError, Incident, extract, parse_incidents
from safeplate_pipeline.feeds import Article

from .conftest import TODAY, fixture_json, make_settings, router

ARTICLE = Article(url="https://news.google.com/rss/articles/CBMiAAA111?oc=5", title="Cockroaches found",
                  snippet="...", publisher="Deccan Chronicle", published=date(2026, 11, 27), official=False)


def _reply(incidents):
    return json.dumps({"incidents": incidents})


def _inc(**kw):
    base = {"restaurant": "Shah Ghouse Hotel", "area": "Gachibowli", "category": "pests", "severity": "high",
            "date": "2026-11-26", "summary": "Officials found cockroaches.", "source_url": ARTICLE.url}
    base.update(kw)
    return base


def test_valid_incident_is_parsed_and_cited_to_the_fetched_article():
    [inc] = parse_incidents(_reply([_inc(source_url="https://evil.example/x")]), ARTICLE, TODAY)
    assert inc == Incident("Shah Ghouse Hotel", "Gachibowli", "pests", "high", date(2026, 11, 26),
                           "Officials found cockroaches.", ARTICLE.url)


def test_model_cannot_set_trust_tier():
    [inc] = parse_incidents(_reply([_inc(trust_tier="verified", authority="FSSAI")]), ARTICLE, TODAY)
    assert not hasattr(inc, "trust_tier") and not hasattr(inc, "authority")


@pytest.mark.parametrize("bad", [
    {"category": "terrible"}, {"severity": "catastrophic"}, {"restaurant": ""}, {"restaurant": 42},
    {"summary": "x"}, {"date": "2026-13-45"}, {"date": "2027-06-01"}, {"date": "2020-01-01"},
])
def test_invalid_incidents_are_dropped(bad):
    assert parse_incidents(_reply([_inc(**bad)]), ARTICLE, TODAY) == []


def test_missing_date_falls_back_to_publication_date():
    [inc] = parse_incidents(_reply([_inc(date=None)]), ARTICLE, TODAY)
    assert inc.observed_on == ARTICLE.published


@pytest.mark.parametrize("raw", ["not json", "[]", '{"incidents": "nope"}', "{}"])
def test_wrong_shape_raises(raw):
    with pytest.raises(ValueError):
        parse_incidents(raw, ARTICLE, TODAY)


def test_incident_count_is_capped():
    assert len(parse_incidents(_reply([_inc()] * 50), ARTICLE, TODAY)) == 20


def _client(**routes):
    return httpx.Client(transport=httpx.MockTransport(router(rss={}, **routes)))


def test_groq_success_does_not_call_gemini():
    calls = []
    with _client(groq=(200, fixture_json("groq_reply.json")), gemini=(500, {}), calls=calls) as c:
        incidents = extract(c, make_settings(), ARTICLE, TODAY)
    assert [i.restaurant for i in incidents] == ["Shah Ghouse Hotel", "Unknown Dhaba"]  # bad category dropped
    assert {r.url.host for r in calls} == {"api.groq.com"}
    body = json.loads(calls[0].content)
    assert body["response_format"] == {"type": "json_object"} and body["temperature"] == 0


def test_falls_back_to_gemini_when_groq_fails_and_keeps_key_out_of_url():
    calls = []
    with _client(groq=(503, {"error": "overloaded"}), gemini=(200, fixture_json("gemini_reply.json")), calls=calls) as c:
        [inc] = extract(c, make_settings(), ARTICLE, TODAY)
    assert inc.category == "licence_suspended"
    gemini = [r for r in calls if r.url.host == "generativelanguage.googleapis.com"][0]
    assert "gemini-test-key" not in str(gemini.url) and gemini.headers["x-goog-api-key"] == "gemini-test-key"


def test_falls_back_when_groq_returns_malformed_json():
    bad = {"choices": [{"message": {"content": "Sure! Here is the JSON you asked for"}}]}
    with _client(groq=(200, bad), gemini=(200, fixture_json("gemini_reply.json"))) as c:
        assert len(extract(c, make_settings(), ARTICLE, TODAY)) == 1


def test_both_failing_raises_without_leaking_keys():
    with _client(groq=(401, {}), gemini=(429, {})) as c, pytest.raises(ExtractionError) as err:
        extract(c, make_settings(), ARTICLE, TODAY)
    assert "groq" in str(err.value) and "gemini" in str(err.value)
    assert "test-key" not in str(err.value)


def test_gemini_only_configuration():
    calls = []
    with _client(gemini=(200, fixture_json("gemini_reply.json")), calls=calls) as c:
        extract(c, make_settings(groq_key=None), ARTICLE, TODAY)
    assert {r.url.host for r in calls} == {"generativelanguage.googleapis.com"}
