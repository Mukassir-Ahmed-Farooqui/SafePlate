"""Match an extracted business name + area to an existing restaurant. Ambiguity means no match:
attaching a raid to the wrong outlet is worse than leaving it for a moderator."""
from __future__ import annotations

import re
from dataclasses import dataclass

from rapidfuzz import fuzz

NAME_THRESHOLD = 88  # token_sort_ratio on normalised names
AREA_THRESHOLD = 85
NO_AREA_THRESHOLD = 95  # stricter when the article gives no locality
GENERIC = {"hotel", "hotels", "restaurant", "restaurants", "the", "and", "family", "multicuisine", "multi", "cuisine",
           "pvt", "ltd", "private", "limited", "veg", "non"}


@dataclass(frozen=True)
class Restaurant:
    id: str
    name: str
    area: str | None


def normalize(text: str) -> str:
    words = re.sub(r"[^a-z0-9 ]+", " ", text.lower().replace("&", " and ")).split()
    return " ".join(w for w in words if w not in GENERIC)


def _name_variants(name: str) -> tuple[str, list[str]]:
    """'Kishkinda Kitchen (Kake Di Hatti)' -> names ['kishkinda kitchen', 'kake di hatti', ...], branch 'kake di hatti'."""
    inner = re.findall(r"\(([^)]*)\)", name)
    base = re.sub(r"\([^)]*\)", " ", name)
    variants = [normalize(base), normalize(name)] + [normalize(i) for i in inner]
    return " ".join(inner), [v for v in variants if v]


def _area_ok(area: str, r: Restaurant, branch: str) -> bool:
    a = normalize(area)
    return any(fuzz.ratio(a, normalize(x)) >= AREA_THRESHOLD for x in (r.area or "", branch) if x)


def best_match(name: str, area: str | None, restaurants: list[Restaurant]) -> Restaurant | None:
    query = normalize(name)
    if not query:
        return None
    scored: list[tuple[float, Restaurant]] = []
    for r in restaurants:
        branch, variants = _name_variants(r.name)
        score = max(fuzz.token_sort_ratio(query, v) for v in variants)
        if score < NAME_THRESHOLD:
            continue
        if area:
            if not _area_ok(area, r, branch):
                continue
        elif score < NO_AREA_THRESHOLD:
            continue
        scored.append((score, r))
    if not scored:
        return None
    scored.sort(key=lambda x: x[0], reverse=True)
    if len(scored) > 1 and scored[1][0] == scored[0][0]:
        return None  # two outlets fit equally well: do not guess
    return scored[0][1]
