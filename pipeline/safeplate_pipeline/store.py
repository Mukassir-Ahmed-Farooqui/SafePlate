"""Supabase (PostgREST) writes with the service-role key. Trust tiers are derived by the database:
inserting a signal_sources row fires private.refresh_trust() (supabase/migrations/0004_workflows.sql), which
makes a signal Verified for an official source, Corroborated at two independent publishers, else Alleged."""
from __future__ import annotations

import re
from datetime import timedelta

import httpx

from .extract import Incident
from .feeds import Article
from .match import Restaurant

CORROBORATION_WINDOW_DAYS = 7
PAGE = 1000


def _quote(value: str) -> str:
    return '"' + value.replace("\\", "\\\\").replace('"', '\\"') + '"'


class Store:
    def __init__(self, client: httpx.Client, url: str, service_key: str):
        self._c = client
        self._base = f"{url}/rest/v1"
        self._h = {"apikey": service_key, "authorization": f"Bearer {service_key}"}

    def _req(self, method: str, path: str, *, params=None, json=None, prefer: str | None = None, headers=None):
        h = dict(self._h, **(headers or {}))
        if prefer:
            h["prefer"] = prefer
        res = self._c.request(method, f"{self._base}/{path}", params=params, json=json, headers=h, timeout=20)
        res.raise_for_status()
        return res.json() if res.content else None

    def restaurants(self) -> list[Restaurant]:
        out: list[Restaurant] = []
        start = 0
        while True:
            rows = self._req("GET", "restaurants", params={"select": "id,name,areas(name)", "order": "id"},
                             headers={"range-unit": "items", "range": f"{start}-{start + PAGE - 1}"})
            out += [Restaurant(r["id"], r["name"], (r.get("areas") or {}).get("name")) for r in rows]
            if len(rows) < PAGE:
                return out
            start += PAGE

    def known_urls(self, urls: list[str]) -> set[str]:
        """URLs already handled: either recorded by the pipeline or already cited as a source."""
        found: set[str] = set()
        for i in range(0, len(urls), 40):
            chunk = "(" + ",".join(_quote(u) for u in urls[i:i + 40]) + ")"
            for table in ("pipeline_seen", "sources"):
                found |= {r["url"] for r in self._req("GET", table, params={"select": "url", "url": f"in.{chunk}"})}
        return found

    def mark_seen(self, url: str, outcome: str) -> None:
        self._req("POST", "pipeline_seen", params={"on_conflict": "url"}, json={"url": url, "outcome": outcome},
                  prefer="resolution=merge-duplicates,return=minimal")

    def upsert_source(self, a: Article) -> str:
        rows = self._req("POST", "sources", params={"on_conflict": "url", "select": "id"},
                         json={"kind": "official" if a.official else "news", "publisher": a.publisher, "url": a.url,
                               "title": a.title, "published_at": a.published.isoformat() if a.published else None},
                         prefer="resolution=merge-duplicates,return=representation")
        return rows[0]["id"]

    def open_signal(self, restaurant_id: str, inc: Incident) -> str | None:
        """An existing live signal for the same outlet + category within a week: the new article corroborates it."""
        lo = (inc.observed_on - timedelta(days=CORROBORATION_WINDOW_DAYS)).isoformat()
        hi = (inc.observed_on + timedelta(days=CORROBORATION_WINDOW_DAYS)).isoformat()
        rows = self._req("GET", "signals", params=[
            ("select", "id"), ("restaurant_id", f"eq.{restaurant_id}"), ("category", f"eq.{inc.category}"),
            ("status", "in.(active,under_appeal)"), ("observed_on", f"gte.{lo}"), ("observed_on", f"lte.{hi}"),
            ("order", "observed_on.desc"), ("limit", "1")])
        return rows[0]["id"] if rows else None

    def insert_signal(self, restaurant_id: str, inc: Incident, a: Article) -> str:
        body = {
            "restaurant_id": restaurant_id, "category": inc.category, "observed_on": inc.observed_on.isoformat(),
            "summary": f"Reported by {a.publisher}: {inc.summary}"[:1000],
            # News starts Alleged; the DB trigger upgrades it. Official feeds are Verified at entry, and the
            # named authority pins that tier (refresh_trust skips signals with an authority).
            "trust_tier": "verified" if a.official else "alleged",
            "authority": a.publisher if a.official else None,
        }
        return self._req("POST", "signals", params={"select": "id"}, json=body, prefer="return=representation")[0]["id"]

    def create_restaurant(self, name: str, area: str) -> Restaurant | None:
        """A business named in a news/official report but not yet listed: add it at locality precision.
        The area must already exist or be geocodable inside Hyderabad; otherwise we return None (stays unmatched)."""
        area_row = self._area(area)
        if area_row is None:
            return None
        slug = _slugify(f"{name}-{area}")
        rows = self._req("POST", "restaurants", params={"on_conflict": "slug", "select": "id,name"},
                         json={"slug": slug, "name": name[:120], "area_id": area_row["id"],
                               "location": area_row["centroid"], "location_precision": "locality"},
                         prefer="resolution=merge-duplicates,return=representation")
        return Restaurant(rows[0]["id"], rows[0]["name"], area) if rows else None

    def _area(self, area: str) -> dict | None:
        slug = _slugify(area)
        rows = self._req("GET", "areas", params={"select": "id,centroid", "slug": f"eq.{slug}"})
        if rows:
            return rows[0]
        pt = geocode_locality(self._c, area)
        if pt is None:
            return None
        lng, lat = pt
        return self._req("POST", "areas", params={"on_conflict": "slug", "select": "id,centroid"},
                         json={"slug": slug, "name": area[:80], "centroid": f"SRID=4326;POINT({lng} {lat})"},
                         prefer="resolution=merge-duplicates,return=representation")[0]

    def link(self, signal_id: str, source_id: str) -> None:
        self._req("POST", "signal_sources", json={"signal_id": signal_id, "source_id": source_id},
                  prefer="resolution=ignore-duplicates,return=minimal")

    def start_run(self) -> str:
        return self._req("POST", "pipeline_runs", params={"select": "id"}, json={}, prefer="return=representation")[0]["id"]

    def finish_run(self, run_id: str, seen: int, upserted: int, errors: list[str], finished: str) -> None:
        self._req("PATCH", "pipeline_runs", params={"id": f"eq.{run_id}"}, prefer="return=minimal",
                  json={"finished_at": finished, "items_seen": seen, "items_upserted": upserted, "errors": errors[:50]})



# Greater Hyderabad bounding box (lng/lat). Geocodes outside it are rejected.
HYD_BOX = (78.20, 17.20, 78.75, 17.65)


def _slugify(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")[:90]


def geocode_locality(client: httpx.Client, area: str) -> tuple[float, float] | None:
    """OpenStreetMap Nominatim (free, 1 req/s, identify ourselves). Locality-level only."""
    try:
        res = client.get("https://nominatim.openstreetmap.org/search", timeout=15,
                         params={"q": f"{area}, Hyderabad, Telangana", "format": "json", "limit": 1,
                                 "viewbox": ",".join(map(str, HYD_BOX)), "bounded": 1},
                         headers={"user-agent": "SafePlate-Hyderabad/1.0 (github.com/Mukassir-Ahmed-Farooqui/SafePlate)"})
        res.raise_for_status()
        hits = res.json()
    except (httpx.HTTPError, ValueError):
        return None
    if not hits:
        return None
    lng, lat = float(hits[0]["lon"]), float(hits[0]["lat"])
    x0, y0, x1, y1 = HYD_BOX
    return (round(lng, 5), round(lat, 5)) if x0 <= lng <= x1 and y0 <= lat <= y1 else None
