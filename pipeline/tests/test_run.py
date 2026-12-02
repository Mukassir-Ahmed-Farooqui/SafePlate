import json

import httpx

from safeplate_pipeline.__main__ import main
from safeplate_pipeline.run import run
from safeplate_pipeline.store import Store

from .conftest import SUPABASE, TODAY, FakeSupabase, fixture_bytes, fixture_json, make_settings, router

GOOGLE_URL = "https://news.google.com/rss/articles/CBMiAAA111?oc=5"
ABQ_URL = "https://news.google.com/rss/articles/CBMiBBB222?oc=5"
OFFICIAL_FEED = "https://foodsafety.telangana.gov.in/rss.xml"
OFFICIAL_URL = "https://foodsafety.telangana.gov.in/press/2026-11-28-tulips"

RESTAURANTS = [
    {"id": "r-sg", "name": "Shah Ghouse Hotel and Restaurant (Gachibowli)", "areas": {"name": "Gachibowli"}},
    {"id": "r-tulips", "name": "Hotel Tulips Grand", "areas": {"name": "Turkayamjal"}},
    {"id": "r-noarea", "name": "Somewhere", "areas": None},
]


def groq_for(request):
    """Answer per article: Shah Ghouse for the Deccan Chronicle item, nothing for anything else."""
    prompt = json.loads(request.content)["messages"][1]["content"]
    if GOOGLE_URL in prompt:
        return 200, fixture_json("groq_reply.json")
    return 200, {"choices": [{"message": {"content": '{"incidents": []}'}}]}


def _run(db, *, dry_run=False, settings=None, calls=None, gemini=(500, {})):
    settings = settings or make_settings()
    rss = {"google": fixture_bytes("google_news.xml"), OFFICIAL_FEED: fixture_bytes("official.xml")}
    with httpx.Client(transport=httpx.MockTransport(router(rss=rss, groq=groq_for, gemini=gemini, supabase=db, calls=calls))) as c:
        store = Store(c, SUPABASE, settings.service_key)
        return run(settings, c, today=TODAY, dry_run=dry_run, store=store)


def test_news_signal_is_inserted_as_alleged_and_linked():
    db = FakeSupabase(RESTAURANTS)
    report = _run(db)
    [signal] = db.written("POST", "signals")
    assert signal["restaurant_id"] == "r-sg" and signal["category"] == "pests"
    assert signal["trust_tier"] == "alleged" and signal["authority"] is None
    assert signal["summary"].startswith("Reported by Deccan Chronicle:")
    [source] = db.written("POST", "sources")
    assert source["kind"] == "news" and source["url"] == GOOGLE_URL  # cites the article, not the model's URL
    # ids are sequential in FakeSupabase: pipeline_runs-1, sources-2, signals-3
    assert db.written("POST", "signal_sources") == [{"signal_id": "signals-3", "source_id": "sources-2"}]
    seen = {b["url"]: b["outcome"] for b in db.written("POST", "pipeline_seen")}
    assert seen == {GOOGLE_URL: "imported", ABQ_URL: "no_incident"}
    assert report.upserted == 1 and report.unmatched and "Unknown Dhaba" in report.unmatched[0]
    [run_update] = db.written("PATCH", "pipeline_runs")
    assert run_update["items_upserted"] == 1 and run_update["items_seen"] == 2


def test_official_feed_signal_is_verified_with_authority():
    db = FakeSupabase(RESTAURANTS)
    settings = make_settings(official_feeds=(OFFICIAL_FEED,), groq_key=None)
    gemini = lambda req: (200, fixture_json("gemini_reply.json")) if OFFICIAL_URL in req.content.decode() else (200, {"candidates": [{"content": {"parts": [{"text": '{"incidents": []}'}]}}]})  # noqa: E731
    _run(db, settings=settings, gemini=gemini)
    official = [s for s in db.written("POST", "signals") if s["restaurant_id"] == "r-tulips"]
    assert official and official[0]["trust_tier"] == "verified"
    assert official[0]["authority"] == "Commissioner of Food Safety, Telangana"
    assert any(s["kind"] == "official" and s["url"] == OFFICIAL_URL for s in db.written("POST", "sources"))
    # The non-government mirror in the same feed never becomes official.
    assert not any(s["url"] == "https://blog.example.com/copy-of-release" and s["kind"] == "official"
                   for s in db.written("POST", "sources"))


def test_second_publisher_corroborates_existing_signal_instead_of_duplicating():
    db = FakeSupabase(RESTAURANTS, open_signals={("r-sg", "pests"): "existing-signal"})
    _run(db)
    assert db.written("POST", "signals") == []
    assert db.written("POST", "signal_sources") == [{"signal_id": "existing-signal", "source_id": "sources-2"}]


def test_known_urls_are_skipped_before_any_llm_call():
    db = FakeSupabase(RESTAURANTS, known_urls={GOOGLE_URL, ABQ_URL})
    calls = []
    report = _run(db, calls=calls)
    assert report.skipped_known == 2 and report.processed == 0
    assert not any(r.url.host == "api.groq.com" for r in calls)
    assert db.written("POST", "signals") == []


def test_extraction_failure_is_not_marked_seen_so_it_retries():
    db = FakeSupabase(RESTAURANTS)
    settings = make_settings()
    rss = {"google": fixture_bytes("google_news.xml")}
    with httpx.Client(transport=httpx.MockTransport(router(rss=rss, groq=(500, {}), gemini=(500, {}), supabase=db))) as c:
        report = run(settings, c, today=TODAY, dry_run=False, store=Store(c, SUPABASE, settings.service_key))
    assert len([e for e in report.errors if e.startswith("extract ")]) == 2
    assert db.written("POST", "pipeline_seen") == []


def test_rejected_insert_is_reported_and_retried_next_run():
    db = FakeSupabase(RESTAURANTS)
    original = db.handle
    db.handle = lambda req: httpx.Response(400, json={"code": "23514"}) if req.method == "POST" and req.url.path.endswith("/signals") else original(req)
    report = _run(db)
    assert any(e.startswith(f"store {GOOGLE_URL}: HTTP 400") for e in report.errors)
    assert GOOGLE_URL not in {b["url"] for b in db.written("POST", "pipeline_seen")}
    assert report.upserted == 0


def test_dry_run_writes_nothing():
    db = FakeSupabase(RESTAURANTS)
    report = _run(db, dry_run=True)
    assert db.writes == []
    assert report.matched and report.matched[0]["restaurant"].startswith("Shah Ghouse")


def test_cli_without_llm_key_exits_2(monkeypatch, capsys):
    for k in ("GROQ_API_KEY", "GEMINI_API_KEY"):
        monkeypatch.delenv(k, raising=False)
    assert main(["--dry-run"]) == 2
    assert "GROQ_API_KEY" in capsys.readouterr().err


def test_cli_without_supabase_refuses_to_write(monkeypatch, capsys):
    monkeypatch.setenv("GROQ_API_KEY", "x")
    for k in ("SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"):
        monkeypatch.delenv(k, raising=False)
    assert main([]) == 2
    assert "SUPABASE_SERVICE_ROLE_KEY" in capsys.readouterr().err


def test_cli_rejects_insecure_official_feed(monkeypatch, capsys):
    monkeypatch.setenv("GROQ_API_KEY", "x")
    monkeypatch.setenv("OFFICIAL_FEEDS", "http://foodsafety.telangana.gov.in/rss")
    assert main(["--dry-run"]) == 2


def test_slugify_and_bbox():
    from safeplate_pipeline.store import HYD_BOX, _slugify
    assert _slugify("Nimrah Cafe & Bakery-Charminar") == "nimrah-cafe-bakery-charminar"
    x0, y0, x1, y1 = HYD_BOX
    assert x0 < 78.4741 < x1 and y0 < 17.3614 < y1
