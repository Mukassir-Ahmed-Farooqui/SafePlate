"""What happened after a suspension: deterministic phrase rules, never the LLM's word.

`cleared`  the article says the AUTHORITY lifted or revoked the suspension, or restored the licence.
`reopened` the outlet is only reported open again ("reopened", "resumed operations") with no stated authority
           action. It is stored as an alleged "reported reopened" signal and never clears a suspension
           (supabase/migrations/0014_clearance_by_authority.sql).

The model may propose either category, but the article text decides: an authority phrase makes it `cleared`, a
plain reopening phrase makes it `reopened`, and with neither the incident is dropped. English, Hindi, Telugu and
Urdu phrasings are covered. A negation just before the phrase ("has not reopened", "yet to lift the suspension")
does not count.
"""
from __future__ import annotations

import re

_SUSP = r"(?:suspension|suspension order)"
_LIC = r"(?:licen[cs]e|fssai licen[cs]e|food licen[cs]e)"

LIFTED: tuple[re.Pattern[str], ...] = tuple(re.compile(p, re.IGNORECASE) for p in (
    # English
    rf"{_SUSP}\s+(?:\w+\s+){{0,3}}(?:was|has been|had been|is|been|got)?\s*(?:revoked|lifted|withdrawn|set aside|quashed)",
    rf"(?:revoked|lifted|withdrew|withdrawn|revokes|lifts|revoking|lifting|quashed)\s+(?:the\s+|its\s+|their\s+)?(?:\w+\s+){{0,3}}{_SUSP}",
    rf"revocation of (?:the\s+)?{_SUSP}",
    rf"{_LIC}\s+(?:was|has been|had been|is|been|got)?\s*(?:restored|reinstated|renewed after suspension)",
    rf"(?:restored|reinstated|restores|reinstates)\s+(?:the\s+|its\s+|their\s+)?{_LIC}",
    # Hindi
    r"निलंबन\s*(?:को\s*)?(?:रद्द|वापस|हटा|समाप्त)",
    r"लाइसेंस\s*(?:को\s*)?(?:फिर से\s*|दोबारा\s*)?बहाल",
    # Telugu
    r"సస్పెన్షన్\s*(?:ను\s*)?(?:ఎత్తివే|రద్దు|ఉపసంహర)",
    r"లైసెన్స్\s*(?:ను\s*)?(?:పునరుద్ధర|తిరిగి\s*ఇచ్చ)",
    # Urdu
    r"معطلی\s*(?:کو\s*)?(?:ختم|واپس|منسوخ)",
    r"لائسنس\s*(?:کو\s*)?(?:دوبارہ\s*)?بحال",
))

REOPENED: tuple[re.Pattern[str], ...] = tuple(re.compile(p, re.IGNORECASE) for p in (
    # English
    r"\bre-?open(?:ed|s|ing)?\b",
    r"\bresum(?:ed|es|ing)\s+(?:its\s+|their\s+)?(?:operations|business|services)\b",
    r"\b(?:open(?:ed)?|operating)\s+again\b",
    r"\bback in business\b",
    # Hindi
    r"(?:फिर से|दोबारा|पुनः)\s*खुल",
    r"कामकाज\s*(?:फिर से|दोबारा)\s*शुरू",
    # Telugu
    r"(?:తిరిగి|మళ్ళీ|మళ్లీ)\s*(?:తెరి|ప్రారంభ)",
    r"పునఃప్రారంభ",
    # Urdu
    r"(?:دوبارہ|پھر سے)\s*(?:کھل|شروع)",
))

# A negation, condition or future tense in the few words before a phrase cancels it ("may reopen after", "until
# the suspension is lifted"): only something that has happened counts.
_NEGATION = re.compile(
    r"(?:\bnot\b|\bnever\b|\bno\b|n't\b|\byet to\b|\brefused to\b|\bwithout\b|\bdenied\b|\buntil\b|\bunless\b|\bbefore\b"
    r"|\bmay\b|\bmight\b|\bwill\b|\bwould\b|\bcan\b|\bcould\b|\bto\b|\bif\b|नहीं|తప్ప|نہیں|نہ)\s*(?:\S+\s*){0,3}$",
    re.IGNORECASE,
)


def _found(patterns: tuple[re.Pattern[str], ...], text: str) -> bool:
    for p in patterns:
        for m in p.finditer(text):
            if not _NEGATION.search(text[max(0, m.start() - 40):m.start()]):
                return True
    return False


def reopen_kind(text: str) -> str | None:
    """'cleared' when the text states an authority lifted/revoked the suspension or restored the licence,
    'reopened' when it only says the outlet is open again, else None."""
    if _found(LIFTED, text):
        return "cleared"
    if _found(REOPENED, text):
        return "reopened"
    return None
