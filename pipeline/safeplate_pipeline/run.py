"""One pipeline run: collect -> skip known URLs -> extract -> match -> upsert -> record the run."""
from __future__ import annotations

import json
from dataclasses import asdict, dataclass, field
from datetime import date, datetime, timezone
from pathlib import Path

import httpx

from .config import Settings
from .extract import ExtractionError, extract
from .feeds import IST, collect
from .match import Restaurant, best_match
from .store import Store

SEED = Path(__file__).resolve().parents[2] / "data" / "seed.json"


@dataclass
class Report:
    dry_run: bool
    articles: int = 0
    skipped_known: int = 0
    processed: int = 0
    incidents: int = 0
    upserted: int = 0
    unmatched: list[str] = field(default_factory=list)
    matched: list[dict] = field(default_factory=list)
    created: list[str] = field(default_factory=list)
    errors: list[str] = field(default_factory=list)

    def to_json(self) -> str:
        return json.dumps(asdict(self), indent=2, default=str)


def today_ist() -> date:
    return datetime.now(IST).date()


def seed_restaurants(path: Path = SEED) -> list[Restaurant]:
    """Dry runs without Supabase match against the bundled demo seed instead."""
    data = json.loads(path.read_text(encoding="utf-8"))
    return [Restaurant(r["id"], r["name"], r.get("area")) for r in data["restaurants"]]


def run(settings: Settings, client: httpx.Client, *, today: date, dry_run: bool, store: Store | None) -> Report:
    report = Report(dry_run=dry_run)
    restaurants = store.restaurants() if store else seed_restaurants()
    articles = collect(client, settings, today, report.errors)
    report.articles = len(articles)
    if store:
        known = store.known_urls([a.url for a in articles])
        report.skipped_known = sum(a.url in known for a in articles)
        articles = [a for a in articles if a.url not in known]
    articles = articles[: settings.max_items]
    report.processed = len(articles)
    run_id = store.start_run() if store and not dry_run else None

    for article in articles:
        try:
            incidents = extract(client, settings, article, today)
        except ExtractionError as exc:
            report.errors.append(f"extract {article.url}: {exc}"[:300])
            continue  # not marked seen: retried next run
        report.incidents += len(incidents)
        imported = unmatched = 0
        source_id = None
        for inc in incidents:
            r = best_match(inc.restaurant, inc.area, restaurants)
            if r is None and inc.area and store and not dry_run:
                # Not listed yet (e.g. a famous outlet raided for the first time): add it, so the report isn't lost.
                try:
                    r = store.create_restaurant(inc.restaurant, inc.area)
                except httpx.HTTPStatusError:
                    r = None
                if r is not None:
                    restaurants.append(r)
                    report.created.append(f"{r.name} ({inc.area})")
            if r is None:
                unmatched += 1
                report.unmatched.append(f"{inc.restaurant} ({inc.area or 'area unknown'}) [{inc.category}] {article.url}")
                continue
            report.matched.append({"restaurant": r.name, "category": inc.category, "severity": inc.severity,
                                   "date": inc.observed_on, "official": article.official, "url": article.url})
            if dry_run or store is None:
                continue
            try:
                source_id = source_id or store.upsert_source(article)
                signal_id = store.open_signal(r.id, inc) or store.insert_signal(r.id, inc, article)
                store.link(signal_id, source_id)
            except httpx.HTTPStatusError as exc:  # one rejected row must not abort the whole run
                report.errors.append(f"store {article.url}: HTTP {exc.response.status_code}")
                continue
            imported += 1
        report.upserted += imported
        if store and not dry_run and not any(e.startswith(f"store {article.url}") for e in report.errors):
            store.mark_seen(article.url, "imported" if imported else "unmatched" if unmatched else "no_incident")

    if run_id and store:
        store.finish_run(run_id, len(articles), report.upserted, report.errors, datetime.now(timezone.utc).isoformat())
    return report
