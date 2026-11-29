import pytest

from safeplate_pipeline.match import Restaurant, best_match, normalize
from safeplate_pipeline.run import seed_restaurants

R = [
    Restaurant("sg-gachi", "Shah Ghouse Hotel and Restaurant (Gachibowli)", "Gachibowli"),
    Restaurant("sg-cafe", "Shah Ghouse Cafe (Shahalibanda)", "Shahalibanda"),
    Restaurant("abq-gachi", "Absolute Barbeque (Gachibowli)", "Gachibowli"),
    Restaurant("abq-bh", "Absolute Barbeque (Banjara Hills)", "Banjara Hills"),
    Restaurant("tulips", "Hotel Tulips Grand", "Turkayamjal"),
    Restaurant("kdh", "Kishkinda Kitchen (Kake Di Hatti)", "Jubilee Hills"),
]


def _id(name, area):
    r = best_match(name, area, R)
    return r.id if r else None


def test_normalize_drops_generic_words():
    assert normalize("The Hotel Shah Ghouse & Restaurant") == "shah ghouse"


@pytest.mark.parametrize("name,area,expected", [
    ("Shah Ghouse Hotel", "Gachibowli", "sg-gachi"),
    ("Shah Ghouse", "Shahalibanda", None),  # cafe is a different name; area alone must not force a match
    ("Shah Ghouse Cafe", "Shahalibanda", "sg-cafe"),
    ("Absolute Barbeque", "Gachibowli", "abq-gachi"),
    ("Absolute Barbecue", "Banjara Hills", "abq-bh"),  # spelling variant
    ("Absolute Barbeque", None, None),  # two outlets, no area: ambiguous
    ("Absolute Barbeque", "Kondapur", None),  # no outlet in that area
    ("Tulips Grand", "Turkayamjal", "tulips"),
    ("Grand", "Turkayamjal", None),  # a fragment is not a name
    ("Hotel Tulips Grand", None, "tulips"),  # unique and exact: area not needed
    ("Kake Di Hatti", "Jubilee Hills", "kdh"),  # alias in parentheses
    ("Paradise Biryani", "Secunderabad", None),
])
def test_matching(name, area, expected):
    assert _id(name, area) == expected


def test_seed_restaurants_load_for_dry_runs():
    rows = seed_restaurants()
    assert len(rows) > 20
    assert best_match("Hotel Tulips Grand", "Turkayamjal", rows).name == "Hotel Tulips Grand"
