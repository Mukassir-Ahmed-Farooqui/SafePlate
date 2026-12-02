"""The pipeline's category list must match the app (TypeScript) and the database enum exactly."""
import re
from pathlib import Path

from safeplate_pipeline.config import CATEGORIES

ROOT = Path(__file__).resolve().parents[2]


def test_matches_typescript_union():
    ts = (ROOT / "src/lib/types.ts").read_text(encoding="utf-8")
    block = re.search(r"export type ViolationCategory =([^;]+);", ts).group(1)
    assert tuple(re.findall(r'"([a-z_]+)"', block)) == CATEGORIES


def test_matches_postgres_enum():
    migrations = sorted((ROOT / "supabase/migrations").glob("*.sql"))
    sql = migrations[0].read_text(encoding="utf-8")
    block = re.search(r"create type public\.violation_category as enum \(([^)]+)\)", sql).group(1)
    values = re.findall(r"'([a-z_]+)'", block)
    for m in migrations[1:]:
        values += re.findall(r"alter type public\.violation_category add value if not exists '([a-z_]+)'", m.read_text(encoding="utf-8"))
    assert tuple(values) == CATEGORIES
