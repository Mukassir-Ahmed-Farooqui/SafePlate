"""CLI: python -m safeplate_pipeline [--dry-run] [--max-items N]

Exit codes: 0 ok, 1 every article failed extraction, 2 configuration error.
"""
from __future__ import annotations

import argparse
import dataclasses
import sys

import httpx

from .config import ConfigError, Settings
from .run import run, today_ist
from .store import Store


def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser(prog="safeplate_pipeline", description=__doc__)
    p.add_argument("--dry-run", action="store_true", help="extract and match, write nothing (uses data/seed.json if Supabase is not configured)")
    p.add_argument("--max-items", type=int, help="override PIPELINE_MAX_ITEMS")
    args = p.parse_args(argv)
    try:
        settings = Settings.from_env()
        if args.max_items is not None:
            if not 1 <= args.max_items <= 500:
                raise ConfigError("--max-items must be between 1 and 500")
            settings = dataclasses.replace(settings, max_items=args.max_items)
        settings.require_llm()
        if not args.dry_run:
            settings.require_supabase()
    except ConfigError as exc:
        print(f"config error: {exc}", file=sys.stderr)
        return 2

    with httpx.Client() as client:
        store = Store(client, settings.supabase_url, settings.service_key) if settings.supabase_url and settings.service_key else None
        report = run(settings, client, today=today_ist(), dry_run=args.dry_run, store=store)
    print(report.to_json())
    failed = sum(e.startswith("extract ") for e in report.errors)
    return 1 if report.processed and failed == report.processed else 0


if __name__ == "__main__":
    sys.exit(main())
