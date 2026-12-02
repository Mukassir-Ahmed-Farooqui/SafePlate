"""Reopen detection: the article text, not the model, decides between 'cleared', 'reopened' and nothing."""
import json
from datetime import date

import pytest

from safeplate_pipeline.extract import parse_incidents
from safeplate_pipeline.feeds import Article
from safeplate_pipeline.reopen import reopen_kind

from .conftest import TODAY


@pytest.mark.parametrize("text", [
    "GHMC food safety officials revoked the suspension of Hotel X's licence after a re-inspection.",
    "The Commissioner of Food Safety lifted the suspension on Tuesday.",
    "The suspension order was withdrawn by the Designated Officer.",
    "Revocation of suspension issued to Cafe Y, Charminar.",
    "Its FSSAI licence has been restored after compliance.",
    "Officials reinstated the licence of the bakery.",
    "खाद्य सुरक्षा विभाग ने होटल का निलंबन रद्द कर दिया।",
    "बेकरी का लाइसेंस बहाल कर दिया गया।",
    "అధికారులు హోటల్ సస్పెన్షన్ ఎత్తివేశారు.",
    "బేకరీ లైసెన్స్ పునరుద్ధరించారు.",
    "فوڈ سیفٹی حکام نے ہوٹل کی معطلی ختم کر دی۔",
    "بیکری کا لائسنس بحال کر دیا گیا۔",
])
def test_explicit_authority_action_is_cleared(text):
    assert reopen_kind(text) == "cleared"


@pytest.mark.parametrize("text", [
    "Hotel X reopened on Monday, a week after the raid.",
    "The bakery has resumed operations in Charminar.",
    "Customers found the restaurant open again on Sunday.",
    "Cafe Y re-opens after renovation.",
    "होटल फिर से खुल गया है।",
    "హోటల్ తిరిగి తెరిచారు.",
    "ہوٹل دوبارہ کھل گیا ہے۔",
])
def test_plain_reopening_is_only_reported_reopened(text):
    assert reopen_kind(text) == "reopened"


@pytest.mark.parametrize("text", [
    "Officials have not lifted the suspension yet.",
    "The outlet will remain shut until the suspension is lifted.",
    "The eatery may reopen after it complies with the notice.",
    "Hotel X has not reopened since the raid.",
    "Officials suspended the licence of Hotel X after finding cockroaches.",
    "होटल दोबारा नहीं खुला।",
    "",
])
def test_negated_conditional_or_unrelated_text_records_nothing(text):
    assert reopen_kind(text) is None


def _article(title, snippet=""):
    return Article(url="https://news.example/a", title=title, snippet=snippet, publisher="Deccan Chronicle",
                   published=date(2026, 11, 27), official=False)


def _reply(category):
    return json.dumps({"incidents": [{"restaurant": "Hotel X", "area": "Charminar", "category": category, "severity": "low",
                                      "date": "2026-11-26", "summary": "Officials acted on the outlet.", "source_url": "x"}]})


def test_model_cannot_clear_a_suspension_the_article_only_calls_reopened():
    [inc] = parse_incidents(_reply("cleared"), _article("Hotel X reopens in Charminar"), TODAY)
    assert inc.category == "reopened"


def test_authority_wording_upgrades_a_model_reopened_to_cleared():
    [inc] = parse_incidents(_reply("reopened"), _article("Hotel X back in business", "GHMC revoked the suspension order."), TODAY)
    assert inc.category == "cleared"


def test_reopen_categories_without_supporting_text_are_dropped():
    assert parse_incidents(_reply("cleared"), _article("Food safety raids continue in Hyderabad"), TODAY) == []


def test_other_categories_are_untouched():
    [inc] = parse_incidents(_reply("pests"), _article("Hotel X reopened; cockroaches found"), TODAY)
    assert inc.category == "pests"
