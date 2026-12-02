"""Shared fixtures. Every HTTP call goes through httpx.MockTransport; real sockets are blocked."""
from __future__ import annotations

import json
import socket
from datetime import date
from pathlib import Path
from urllib.parse import parse_qs

import httpx
import pytest

from safeplate_pipeline.config import DEFAULT_OFFICIAL_DOMAINS, Settings

FIXTURES = Path(__file__).parent / "fixtures"
TODAY = date(2026, 11, 28)
SUPABASE = "https://test-project.supabase.co"


def fixture_bytes(name: str) -> bytes:
    return (FIXTURES / name).read_bytes()


def fixture_json(name: str) -> dict:
    return json.loads(fixture_bytes(name))


@pytest.fixture(autouse=True)
def no_network(monkeypatch):
    def guard(*_a, **_k):
        raise RuntimeError("network access is not allowed in tests")
    monkeypatch.setattr(socket.socket, "connect", guard)
    monkeypatch.setattr(socket, "create_connection", guard)


def make_settings(**overrides) -> Settings:
    base = dict(
        supabase_url=SUPABASE, service_key="service-key-for-tests", groq_key="groq-test-key", gemini_key="gemini-test-key",
        groq_model="llama-test", gemini_model="gemini-test", queries=("Hyderabad food safety raid",),
        official_feeds=(), official_domains=DEFAULT_OFFICIAL_DOMAINS, lookback_days=7, max_items=40,
    )
    base.update(overrides)
    return Settings(**base)


class FakeSupabase:
    """Just enough PostgREST to exercise the store. Records every write for assertions."""

    def __init__(self, restaurants, known_urls=(), open_signals=None):
        self.restaurants = restaurants
        self.known_urls = set(known_urls)
        self.open_signals = open_signals or {}  # (restaurant_id, category) -> signal id
        self.writes: list[tuple[str, str, dict]] = []
        self._ids = 0

    def _id(self, prefix: str) -> str:
        self._ids += 1
        return f"{prefix}-{self._ids}"

    def handle(self, request: httpx.Request) -> httpx.Response:
        assert request.headers["authorization"] == "Bearer service-key-for-tests"
        table = request.url.path.rsplit("/", 1)[-1]
        q = parse_qs(request.url.query.decode())
        if request.method == "GET":
            if table == "restaurants":
                return httpx.Response(200, json=self.restaurants)
            if table in ("pipeline_seen", "sources"):
                wanted = json.loads("[" + q["url"][0][len("in.("):-1] + "]")
                return httpx.Response(200, json=[{"url": u} for u in wanted if u in self.known_urls])
            if table == "areas":
                return httpx.Response(200, json=[])  # unknown area -> geocoder decides
            if table == "signals":
                rid = q["restaurant_id"][0][3:]
                cat = q["category"][0][3:]
                sid = self.open_signals.get((rid, cat))
                return httpx.Response(200, json=[{"id": sid}] if sid else [])
        body = json.loads(request.content or b"{}")
        self.writes.append((request.method, table, body))
        if table in ("sources", "signals", "pipeline_runs") and request.method == "POST":
            return httpx.Response(201, json=[{"id": self._id(table)}])
        return httpx.Response(204)

    def written(self, method: str, table: str) -> list[dict]:
        return [b for m, t, b in self.writes if m == method and t == table]


def router(*, rss: dict[str, bytes], groq=None, gemini=None, supabase: FakeSupabase | None = None, calls: list | None = None):
    """Build a MockTransport handler. `groq` / `gemini` are (status, json) tuples or callables."""
    def handle(request: httpx.Request) -> httpx.Response:
        if calls is not None:
            calls.append(request)
        host = request.url.host
        if host == "news.google.com" or str(request.url) in rss:
            return httpx.Response(200, content=rss.get(str(request.url), rss.get("google", b"<rss/>")))
        if host == "api.groq.com":
            status, payload = groq(request) if callable(groq) else groq
            return httpx.Response(status, json=payload)
        if host == "generativelanguage.googleapis.com":
            status, payload = gemini(request) if callable(gemini) else gemini
            return httpx.Response(status, json=payload)
        if host == "nominatim.openstreetmap.org":
            return httpx.Response(200, json=[])  # tests: locality not found, incident stays unmatched
        if supabase and host == "test-project.supabase.co":
            return supabase.handle(request)
        raise AssertionError(f"unexpected request {request.method} {request.url}")
    return handle
