# CLAUDE.md — SafePlate Hyderabad

Guidance for AI coding agents (and humans) working in this repository.

## Skills — read before you change anything

Skill files live in [`.claude/skills/`](.claude/skills/). Load the ones that match the task:

| Skill | Use it for |
|---|---|
| [`karpathy.md`](.claude/skills/karpathy.md) | **Always.** Think first, simplest change, surgical diffs, verify every goal. |
| [`frontend-design.md`](.claude/skills/frontend-design.md) | New or reshaped UI: intentional visual direction, not template defaults. |
| [`uiux-pro-max.md`](.claude/skills/uiux-pro-max.md) | UX, accessibility, responsive layout, typography, colour. |
| [`webapp-testing.md`](.claude/skills/webapp-testing.md) | Playwright checks (`tests/smoke/smoke_test.py`): recon first, then assertions. |
| [`tob-sharp-edges.md`](.claude/skills/tob-sharp-edges.md) | Any auth, config, secret, upload, RLS or API change: secure defaults, no footguns. |
| [`tob-supply-chain-risk-auditor.md`](.claude/skills/tob-supply-chain-risk-auditor.md) | Adding or upgrading a dependency (npm, pip, GitHub Actions). |

## What this is

A food-hygiene transparency platform for Hyderabad: aggregates official raids, news, inspections and
evidence-based citizen reports into a decaying, trust-weighted SafePlate Score per restaurant, with right of
reply and corrective-action recovery for businesses. Three audiences: citizens, businesses, inspectors.

Stack: Next.js 16 (App Router, React 19, TypeScript strict) · Supabase (Postgres + PostGIS, Auth magic links,
Storage, RLS) · Tailwind 3 + Radix · Leaflet/OSM · Python 3.11 news pipeline · GitHub Actions cron · Vercel.

## Commands

```bash
npm ci                 # .npmrc: ignore-scripts=true, save-exact=true
npm run dev            # demo mode if NEXT_PUBLIC_SUPABASE_* are unset
npm run lint           # eslint flat config (eslint.config.mjs), must be 0 warnings
npm run typecheck
npm test               # vitest: scoring, SQL mirror, security, seed, env
npm run build
cd pipeline && python -m pytest                     # pipeline tests, no network
cd pipeline && python -m safeplate_pipeline --dry-run
supabase db reset && supabase test db               # local migrations + pgTAP RLS tests
```

## Conventions (keep these true)

- **Demo mode** is a first-class path: no Supabase env ⇒ read-only seed data from `data/seed.json`, every write
  route returns 503, a banner says so. Never break it; CI builds in demo mode.
- **Single sources of truth, mirrored and tested**: scoring constants in `src/lib/scoring/constants.ts` ↔
  `supabase/migrations/0002_scoring.sql` (`tests/sql-mirror.test.ts`); violation categories in
  `src/lib/types.ts` ↔ `0001_schema.sql` ↔ `pipeline/safeplate_pipeline/config.py` (`pipeline/tests/test_categories.py`).
- **Seed data is generated**: edit `scripts/seed_source.py`, run `npm run seed:build`; never hand-edit
  `data/seed.json` or `supabase/seed.sql`. Real signals cite a real source URL; fictional rows are `[Demo]` + `is_demo`.
- **Trust tiers are derived by the database**, never by clients or the LLM: official source or inspection ⇒
  Verified; ≥2 independent publishers or a geo-verified photo ⇒ Corroborated; else Alleged.
- **Every state-changing route goes through `writeRoute()`** (`src/lib/server/api.ts`): demo guard → secrets →
  verified session → role → rate limit → strict zod body (exact `application/json`, no cross-site). Prefer the
  user's JWT (`createUserClient`) so RLS applies; use `createAdminClient` only after the route's own checks.
- **RLS on every table, no implicit grants.** A new table needs `enable row level security` + `revoke all`, and
  an explicit grant + policy pair if clients may touch it. Privileged logic = `SECURITY DEFINER` function in SQL
  with `set search_path = ''` that re-checks the caller's role.
- **Fail closed**: missing Turnstile/CRON/webhook secrets reject requests; placeholders from `.env.example` count as unset.
- **Uploads**: server picks the path (`<purpose>/<uid>/<uuid>.<ext>`), private bucket, magic-byte sniffing,
  public copies only after moderation and metadata stripping.
- **Privacy**: no raw IPs (salted hash only), reporter identity never public, public report coordinates rounded to ~100 m.
- **Migrations are append-only**: add `supabase/migrations/000N_*.sql`; never edit an applied one.
- **Dependencies**: exact pins, lockfiles committed, pip installs with `--require-hashes`; justify every new package.
- **Style**: match the surrounding code; small focused components; no new abstractions for single use.
