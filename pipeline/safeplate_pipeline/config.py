"""Pipeline settings, read once from the environment. Nothing here has an insecure default."""
from __future__ import annotations

import os
from dataclasses import dataclass

# Mirrors `ViolationCategory` in src/lib/types.ts and the `violation_category` enum (0001_schema.sql plus values
# added later with `alter type ... add value`). tests/test_categories.py fails if they drift.
CATEGORIES: tuple[str, ...] = (
    "pests", "rotten", "expired", "dirty_storage", "no_licence", "licence_suspended",
    "notice", "records", "sickness", "other", "inspection_pass", "cleared", "reopened",
)
SEVERITIES: tuple[str, ...] = ("low", "medium", "high")

# Google News RSS searches. `when:7d` keeps each feed to the last week.
DEFAULT_QUERIES: tuple[str, ...] = (
    "Hyderabad food safety raid restaurant",
    "Telangana food safety task force hotel",
    "GHMC food safety inspection restaurant",
    "Hyderabad restaurant FSSAI licence suspended",
    "Cyberabad food safety inspection",
)

# A source is "official" (=> Verified) only if it came from an OFFICIAL_FEEDS url AND its link is on one of
# these government domains. Google News results are never official, whatever the article says.
DEFAULT_OFFICIAL_DOMAINS: tuple[str, ...] = ("telangana.gov.in", "fssai.gov.in", "ghmc.gov.in")
OFFICIAL_PUBLISHER = "Commissioner of Food Safety, Telangana"


class ConfigError(Exception):
    """A required setting is missing or invalid. The CLI exits 2 on this."""


def _csv(value: str | None) -> tuple[str, ...]:
    return tuple(v.strip() for v in (value or "").split(",") if v.strip())


def _int(name: str, default: int, lo: int, hi: int) -> int:
    raw = os.environ.get(name, "").strip()
    if not raw:
        return default
    try:
        value = int(raw)
    except ValueError as exc:
        raise ConfigError(f"{name} must be an integer") from exc
    if not lo <= value <= hi:
        raise ConfigError(f"{name} must be between {lo} and {hi}")
    return value


@dataclass(frozen=True)
class Settings:
    supabase_url: str | None
    service_key: str | None
    groq_key: str | None
    gemini_key: str | None
    groq_model: str
    gemini_model: str
    queries: tuple[str, ...]
    official_feeds: tuple[str, ...]
    official_domains: tuple[str, ...]
    lookback_days: int
    max_items: int

    @classmethod
    def from_env(cls) -> "Settings":
        env = os.environ.get
        feeds = _csv(env("OFFICIAL_FEEDS"))
        if any(not f.startswith("https://") for f in feeds):
            raise ConfigError("OFFICIAL_FEEDS must contain https:// URLs only")
        url = (env("SUPABASE_URL") or env("NEXT_PUBLIC_SUPABASE_URL") or "").strip() or None
        if url and not url.startswith("https://") and not url.startswith("http://127.0.0.1"):
            raise ConfigError("SUPABASE_URL must be https:// (or http://127.0.0.1 for a local stack)")
        return cls(
            supabase_url=url.rstrip("/") if url else None,
            service_key=(env("SUPABASE_SERVICE_ROLE_KEY") or "").strip() or None,
            groq_key=(env("GROQ_API_KEY") or "").strip() or None,
            gemini_key=(env("GEMINI_API_KEY") or "").strip() or None,
            groq_model=(env("GROQ_MODEL") or "").strip() or "openai/gpt-oss-120b",
            gemini_model=(env("GEMINI_MODEL") or "").strip() or "gemini-2.0-flash",
            queries=_csv(env("PIPELINE_QUERIES")) or DEFAULT_QUERIES,
            official_feeds=feeds,
            official_domains=_csv(env("OFFICIAL_DOMAINS")) or DEFAULT_OFFICIAL_DOMAINS,
            lookback_days=_int("PIPELINE_LOOKBACK_DAYS", 7, 1, 60),
            max_items=_int("PIPELINE_MAX_ITEMS", 40, 1, 500),
        )

    def require_llm(self) -> None:
        if not (self.groq_key or self.gemini_key):
            raise ConfigError("Set GROQ_API_KEY and/or GEMINI_API_KEY: extraction needs at least one LLM")

    def require_supabase(self) -> None:
        if not (self.supabase_url and self.service_key):
            raise ConfigError("Set SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL) and SUPABASE_SERVICE_ROLE_KEY, or use --dry-run")
