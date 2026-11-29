"""Builds data/seed.json (demo mode) and supabase/seed.sql (database) from scripts/seed_source.py.
Run: python3 scripts/build_seed.py
"""
import hashlib
import json
import sys
import uuid
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import seed_source as src  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
NS = uuid.UUID("6f1b8a52-58f0-4c43-9a43-0b5d1d0a7c11")


def uid(*parts: str) -> str:
    return str(uuid.uuid5(NS, "/".join(parts)))


def jitter(slug: str) -> tuple[float, float]:
    """Deterministic offset (<= ~250 m) so pins in the same locality do not overlap."""
    h = hashlib.sha256(slug.encode()).digest()
    return ((h[0] / 255 - 0.5) * 0.0045, (h[1] / 255 - 0.5) * 0.0045)


def build():
    areas = [{"id": uid("area", k), "slug": k, "name": n, "lat": lat, "lng": lng} for k, (n, lat, lng) in src.AREAS.items()]
    sources = {}
    for k, (kind, pub, url, title, date) in {**src.S, **src.DEMO_SOURCES}.items():
        sources[k] = {"id": uid("source", url), "kind": kind, "publisher": pub, "url": url, "title": title, "published_at": date}

    restaurants, signals, reports = [], [], []

    def add_restaurant(slug, name, area_key, cuisine, caterer, demo):
        a_name, lat, lng = src.AREAS[area_key]
        dy, dx = jitter(slug)
        r = {
            "id": uid("restaurant", slug), "slug": slug, "name": name, "area": a_name, "area_slug": area_key,
            "address": None, "lat": round(lat + dy, 6), "lng": round(lng + dx, 6),
            "location_precision": "locality", "fssai_licence": None, "cuisine": cuisine,
            "is_caterer": caterer, "is_demo": demo, "claimed": False,
        }
        restaurants.append(r)
        return r

    for slug, name, area_key, cuisine, caterer, sigs in src.R:
        r = add_restaurant(slug, name, area_key, cuisine, caterer, False)
        for i, (cat, date, authority, summary, skeys, pct) in enumerate(sigs):
            corr = src.REAL_CORRECTIVE.get((slug, cat))
            sid = uid("signal", slug, str(i))
            signals.append({
                "id": sid, "restaurant_id": r["id"], "category": cat, "trust_tier": "verified",
                "observed_on": date, "summary": summary, "status": "active", "authority": authority,
                "hygiene_score_pct": pct, "source_ids": [sources[k]["id"] for k in skeys], "is_demo": False,
                "corrective": None if not corr else {
                    "id": uid("corrective", sid), "signal_id": sid, "description": corr["description"],
                    "status": corr["status"], "proof_url": None, "source_url": sources[corr["source_key"]]["url"],
                    "created_at": corr["created_at"],
                },
                "responses": [],
            })

    for slug, name, area_key, cuisine, caterer in src.DEMO:
        add_restaurant(slug, name, area_key, cuisine, caterer, True)
    by_slug = {r["slug"]: r for r in restaurants}

    for i, (slug, cat, date, summary, skeys, tier) in enumerate(src.DEMO_SIGNALS):
        sid = uid("demo-signal", slug, str(i))
        signals.append({
            "id": sid, "restaurant_id": by_slug[slug]["id"], "category": cat, "trust_tier": tier or "alleged",
            "observed_on": date, "summary": summary, "status": "active", "authority": None, "hygiene_score_pct": None,
            "source_ids": [sources[k]["id"] for k in skeys], "is_demo": True, "corrective": None, "responses": [],
        })
    sig_index = {(s["restaurant_id"], s["category"]): s for s in signals if s["is_demo"]}
    for slug, cat, body, date in src.DEMO_RESPONSES:
        s = sig_index[(by_slug[slug]["id"], cat)]
        s["responses"].append({"id": uid("response", s["id"]), "signal_id": s["id"], "body": body, "created_at": date})
    for slug, cat, desc, status, date in src.DEMO_CORRECTIVE:
        s = sig_index[(by_slug[slug]["id"], cat)]
        s["corrective"] = {"id": uid("corrective", s["id"]), "signal_id": s["id"], "description": desc, "status": status,
                           "proof_url": None, "source_url": None, "created_at": date}

    for i, (slug, cat, desc, geo, sick, hours, dlat, dlng, who, status) in enumerate(src.DEMO_REPORTS):
        r = by_slug[slug]
        reports.append({
            "id": uid("report", slug, str(i)), "restaurant_id": r["id"], "category": cat, "description": desc,
            "hours_ago": hours, "geo_check": geo, "is_sickness": sick, "reporter_display": who,
            "lat": round(r["lat"] + dlat, 6), "lng": round(r["lng"] + dlng, 6), "status": status, "is_demo": True,
            "signal_id": next((s["id"] for s in signals if s["is_demo"] and s["restaurant_id"] == r["id"]
                               and s["category"] == cat and status == "approved"), None),
        })

    return {"areas": areas, "sources": list(sources.values()), "restaurants": restaurants, "signals": signals, "reports": reports}


def q(v):
    if v is None:
        return "null"
    if isinstance(v, bool):
        return "true" if v else "false"
    if isinstance(v, (int, float)):
        return str(v)
    return "'" + str(v).replace("'", "''") + "'"


def to_sql(d) -> str:
    out = ["-- GENERATED by scripts/build_seed.py — do not edit by hand.",
           "-- Real signals cite their sources; [Demo] rows are fictional and flagged is_demo.", "begin;"]
    for a in d["areas"]:
        out.append(f"insert into public.areas (id, slug, name, centroid) values ({q(a['id'])}, {q(a['slug'])}, {q(a['name'])}, "
                   f"extensions.st_setsrid(extensions.st_makepoint({a['lng']}, {a['lat']}), 4326)::extensions.geography) on conflict (id) do nothing;")
    for s in d["sources"]:
        out.append(f"insert into public.sources (id, kind, publisher, url, title, published_at) values ({q(s['id'])}, {q(s['kind'])}, "
                   f"{q(s['publisher'])}, {q(s['url'])}, {q(s['title'])}, {q(s['published_at'])}) on conflict (id) do nothing;")
    area_id = {a["slug"]: a["id"] for a in d["areas"]}
    for r in d["restaurants"]:
        out.append(
            "insert into public.restaurants (id, slug, name, area_id, cuisine, location, location_precision, is_caterer, is_demo) values ("
            f"{q(r['id'])}, {q(r['slug'])}, {q(r['name'])}, {q(area_id[r['area_slug']])}, {q(r['cuisine'])}, "
            f"extensions.st_setsrid(extensions.st_makepoint({r['lng']}, {r['lat']}), 4326)::extensions.geography, {q(r['location_precision'])}, "
            f"{q(r['is_caterer'])}, {q(r['is_demo'])}) on conflict (id) do nothing;")
    for s in d["signals"]:
        out.append(
            "insert into public.signals (id, restaurant_id, category, trust_tier, observed_on, summary, status, authority, hygiene_score_pct, is_demo) values ("
            f"{q(s['id'])}, {q(s['restaurant_id'])}, {q(s['category'])}, {q(s['trust_tier'])}, {q(s['observed_on'])}, {q(s['summary'])}, "
            f"'active', {q(s['authority'])}, {q(s['hygiene_score_pct'])}, {q(s['is_demo'])}) on conflict (id) do nothing;")
        for sid in s["source_ids"]:
            out.append(f"insert into public.signal_sources (signal_id, source_id) values ({q(s['id'])}, {q(sid)}) on conflict do nothing;")
        c = s["corrective"]
        if c:
            out.append("insert into public.corrective_actions (id, signal_id, restaurant_id, description, status, source_url, created_at) values ("
                       f"{q(c['id'])}, {q(s['id'])}, {q(s['restaurant_id'])}, {q(c['description'])}, {q(c['status'])}, {q(c['source_url'])}, {q(c['created_at'])}) on conflict (id) do nothing;")
        for resp in s["responses"]:
            out.append("insert into public.business_responses (id, signal_id, restaurant_id, body, status, created_at) values ("
                       f"{q(resp['id'])}, {q(s['id'])}, {q(s['restaurant_id'])}, {q(resp['body'])}, 'published', {q(resp['created_at'])}) on conflict (id) do nothing;")
    for r in d["reports"]:
        out.append(
            "insert into public.citizen_reports (id, restaurant_id, category, description, geo_check, is_sickness, reporter_display, location, status, signal_id, is_demo, created_at) values ("
            f"{q(r['id'])}, {q(r['restaurant_id'])}, {q(r['category'])}, {q(r['description'])}, {q(r['geo_check'])}, {q(r['is_sickness'])}, "
            f"{q(r['reporter_display'])}, extensions.st_setsrid(extensions.st_makepoint({r['lng']}, {r['lat']}), 4326)::extensions.geography, "
            f"{q(r['status'])}, {q(r['signal_id'])}, true, now() - interval '{int(r['hours_ago'])} hours') on conflict (id) do nothing;")
    out.append("update public.signals set trust_tier = public.derive_trust_tier(id) where authority is null;")
    out.append("select public.detect_outbreaks();")
    out.append("commit;")
    return "\n".join(out) + "\n"


if __name__ == "__main__":
    data = build()
    (ROOT / "data").mkdir(exist_ok=True)
    (ROOT / "data" / "seed.json").write_text(json.dumps(data, indent=1, ensure_ascii=False) + "\n")
    (ROOT / "supabase").mkdir(exist_ok=True)
    (ROOT / "supabase" / "seed.sql").write_text(to_sql(data))
    real = [r for r in data["restaurants"] if not r["is_demo"]]
    print(f"restaurants: {len(real)} real + {len(data['restaurants']) - len(real)} demo; signals: {len(data['signals'])}; "
          f"sources: {len(data['sources'])}; demo reports: {len(data['reports'])}")
