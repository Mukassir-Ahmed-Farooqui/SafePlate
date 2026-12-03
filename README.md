# SafePlate Hyderabad

**Know what's behind the kitchen door.** A live food-hygiene transparency platform for Hyderabad: every
food-safety raid, licence suspension, inspection score and evidence-backed citizen report in one place, turned
into a single trust-weighted **SafePlate Score** per restaurant — with a fair right of reply for businesses and
an "inspect next" queue for food-safety officers.

> Built for the MJCET × IEEE SMC hackathon, problem 1703 — *Live Food Hygiene Transparency Platform for
> Hyderabad* (UrbanTech). Runs entirely on free tiers. Works with **zero configuration** in demo mode.

---

## Why

Telangana's Commissioner of Food Safety task force publishes raid findings almost every week — cockroaches,
rotten meat, expired stock, suspended licences — but they are scattered across X posts and news articles and
forgotten within days. Diners can't check a place before ordering, caterers for weddings can't be vetted, and
inspectors have no data-driven way to choose where to go next. SafePlate fixes all three.

## Screenshots

_Placeholders — capture from a running build (`npm run build && npx next start`) and save under `docs/screenshots/`._

1. `docs/screenshots/01-home.png` — home: search, map of Hyderabad, latest verified actions
2. `docs/screenshots/02-restaurants-map.png` — list + map with score seals and filters
3. `docs/screenshots/03-profile.png` — restaurant profile: score, breakdown, evidence timeline with trust badges
4. `docs/screenshots/04-report.png` — citizen report with photo, EXIF geo-check and consent
5. `docs/screenshots/05-owner.png` — business portal: right of reply, corrective-action upload, appeal
6. `docs/screenshots/06-inspector.png` — inspector "inspect next" risk queue + outbreak alert
7. `docs/screenshots/07-admin.png` — moderation queue with SLA timers
8. `docs/screenshots/08-sticker.png` — printable QR entrance sticker
9. `docs/screenshots/09-telugu.png` — the same profile in Telugu / Urdu (RTL)

## Architecture

```mermaid
flowchart LR
  subgraph Sources
    GN[Google News RSS<br/>Hyderabad / Telangana raids]
    CFS[Commissioner of Food Safety<br/>official feeds - optional]
    CIT[Citizens<br/>photo + GPS reports]
    INS[Inspectors<br/>field mode]
    OWN[Business owners<br/>replies, fixes, appeals]
  end

  subgraph GHA[GitHub Actions - every 6 h]
    PIPE[Python pipeline<br/>scrape - LLM extract - fuzzy match]
    LLM[(Groq<br/>Gemini fallback)]
  end

  subgraph SB[Supabase - free tier]
    DB[(Postgres + PostGIS<br/>RLS on every table)]
    TRG[SQL triggers and functions<br/>trust tiers, score, outbreaks,<br/>moderation SLAs, notifications]
    ST[(Storage<br/>private raw / public stripped)]
    AUTH[Auth<br/>magic links]
  end

  subgraph Vercel
    APP[Next.js 16 app<br/>citizen, owner, inspector, admin portals]
    API["Open data API /api/v1"]
    CRON["/api/cron/dispatch-alerts"]
  end

  GN --> PIPE
  CFS --> PIPE
  PIPE <--> LLM
  PIPE -- service role upsert --> DB
  PIPE -- then --> CRON
  CIT --> APP
  INS --> APP
  OWN --> APP
  APP -- user JWT, RLS --> DB
  APP -- signed uploads --> ST
  APP --> AUTH
  DB --- TRG
  CRON --> TG[Telegram bot]
  CRON --> EM[Resend email]
  API --> DEV[Journalists, researchers,<br/>food-delivery apps]
```

## Feature map — every line of the problem statement

| Problem statement asks for | What SafePlate does | Where |
|---|---|---|
| **Aggregate** hygiene information from multiple sources | Official raids, news, inspector logs, citizen reports and business responses in one evidence timeline per restaurant, each item with its citation. 6-hourly pipeline: Google News RSS + optional Commissioner of Food Safety feeds → LLM extraction to strict JSON → fuzzy match → upsert. Seeded with 62 restaurants and 111 signals from real 2025–26 Hyderabad raids and inspection drives (every real signal cites its source URL; 7 clearly labelled `[Demo]` restaurants are fictional). | `pipeline/`, `scripts/seed_source.py`, `/r/[slug]` |
| **Detect risk** | Decaying, trust-weighted SafePlate Score with Good / Caution / High-risk bands; "Inspect next" risk queue for officers (score deficit, recent signals, sickness reports, staleness, suspensions); automatic **outbreak detection** (≥3 sickness reports within 2 km in 48 h) that alerts inspectors. | `src/lib/scoring/`, `0002_scoring.sql`, `0004_workflows.sql`, `/inspector` |
| Distinguish **verified vs alleged** information | Three trust tiers derived **in the database**: **Verified** (official source or inspection, weight 1.0), **Corroborated** (≥2 independent publishers or a geo-verified photo, 0.6), **Alleged** (0.2). Badges on every item; the methodology page explains it. | `derive_trust_tier()`, `trust-badge.tsx`, `/methodology` |
| **Regularly updated** profiles | Pipeline every 6 h; scores recompute on read with a 90-day time constant, so old problems fade; each profile shows the confidence level and last official record; followers get Telegram/email alerts on new signals. | `.github/workflows/pipeline.yml`, `restaurant_scores` view, `/alerts` |
| **Evidence-based citizen reports** | Sign-in with a confirmed email + rate limit + Turnstile (when configured); photo upload to a private bucket with magic-byte checks; EXIF GPS checked against the premises (within 200 m ⇒ Corroborated); SHA-256 and perceptual-hash duplicate detection; moderator approval before publication; public copy stripped of all metadata; reporter anonymous by default. | `/report`, `/api/reports`, `src/lib/security/` |
| **Business response / corrective action** | Verified owners (FSSAI certificate checked by a moderator) can publish a reply, upload proof of a fix (recovers 30 % of that deduction when approved, 60 % when an inspector verifies it) and appeal a signal (7-day SLA; upheld ⇒ retracted). QR entrance sticker shows the live score. | `/owner`, `/api/owner/*`, `/r/[slug]/sticker` |
| **Three audiences** | **Citizens**: search, map, profiles, reports, alerts, caterer checker, Telugu/Hindi/Urdu. **Businesses**: claim, reply, fix, appeal, sticker. **Authorities**: inspect-next queue, field mode, outbreak alerts, moderation with SLAs, audit log, open data API. | `/`, `/owner`, `/inspector`, `/admin`, `/api-docs` |

Also: PWA with offline page, CC BY 4.0 open data API (`/api/v1/restaurants`, `/api/v1/restaurants/{id}`,
`/api/v1/outbreaks`, `/api/v1/digest`) and an RSS feed (`/feed.xml`), `/takedown` grievance form, privacy and
terms pages, demo mode with fictional `[Demo]` rows clearly flagged.

### Pages at a glance

| Path | What it is |
|---|---|
| `/` | Landing page: look-up box, live counts from `landing_stats()`, the newest real suspension, raids this week, how scoring works, FAQ (en/hi/te/ur) |
| `/map` | City map with score seals (red ring = live licence suspension), area risk layer and the latest official actions |
| `/restaurants`, `/r/[slug]` | Register and profiles: red **Licence suspended** badge, "Cleared after re-inspection on …" once a later clean inspection or verified fix is on record, WhatsApp share and a per-restaurant Open Graph card |
| `/repeat-offenders` | Outlets with enforcement actions on 2+ different dates (at least one Verified/Corroborated), with a compact timeline |
| `/areas` | Per-locality average score, high-risk and suspended counts, plus the area layer on the map |
| `/signup`, `/login`, `/forgot-password`, `/auth/reset` | Email + password or magic-link sign-in, password reset |
| `/account` | Display name, home area, preferred language, change password/email, sign out everywhere, delete account, and *My activity* (reports with moderation status, follows, claims) |

## Scoring

```
SafePlate Score = 100 − Σ  severity(category) × trust_weight(tier) × e^(−days / 90) × (1 − recovery)
                  (clamped to 0–100; retracted signals never count)
```

| Category | Severity | | Tier | Weight | | Corrective action | Recovery |
|---|---|---|---|---|---|---|---|
| FSSAI licence suspended | 15 | | Verified | 1.0 | | submitted | 0 |
| Pests / rodents | 10 | | Corroborated | 0.6 | | approved by moderator | 0.3 |
| Rotten / spoiled food | 10 | | Alleged | 0.2 | | verified by re-inspection | 0.6 |
| Illness reported | 8 | | | | | rejected | 0 |
| Expired food | 7 | | | | | | |
| Unhygienic storage / kitchen | 5 | | | | | | |
| No valid licence | 4 | | | | | | |
| Notice / other | 3 | | | | | | |
| Missing records | 2 | | | | | | |
| Clean inspection | 0 (raises confidence) | | | | | | |

Bands: **Good ≥ 85**, **Caution 65–84**, **High risk < 65**, *No data* when nothing has been recorded.
Confidence: high (a Verified record in the last 12 months), medium (Corroborated), low (otherwise).
The constants live in `src/lib/scoring/constants.ts` and are mirrored in `supabase/migrations/0002_scoring.sql`;
a unit test fails if they drift. The pipeline's LLM also assigns a `severity` (low/medium/high) to each
extracted incident for review, but the score always uses the fixed category severities above.

**Inspect-next risk** = (100 − score) + 8 × open signals in 30 days (cap 40) + 15 × sickness reports in 7 days
(cap 45) + 50 if in an active outbreak + days since last inspection ÷ 12 (cap 30; never inspected = 30) + 20 if
recently suspended.

## Best practices & skills applied

The repository ships its agent skills in `.claude/skills/` (see `CLAUDE.md`):

- **Karpathy guidelines** — surgical diffs, simplest solution, every goal verified by a test.
- **frontend-design + ui-ux-pro-max** — deliberate visual identity (score seal, trust badges), WCAG-minded
  contrast and focus states, responsive layouts, RTL for Urdu, loading/empty/error states.
- **webapp-testing** — Playwright smoke test over 17 pages, the API and security headers in demo mode.
- **Trail of Bits sharp-edges** — secure defaults, fail-closed secrets, no footgun config. See `SECURITY.md`
  for the review, the four fixes it produced and the accepted risks.
- **Trail of Bits supply-chain-risk-auditor** — exact pins, lockfiles, `ignore-scripts`, hash-locked pip,
  Dependabot with cooldown, least-privilege CI.
- Security: RLS on every table, SECURITY DEFINER functions with pinned `search_path`, CSP nonces, HSTS,
  zod-validated inputs, rate limits, Turnstile, append-only audit log, salted IP hashes, EXIF stripping.
- Quality: TypeScript strict, ESLint (Next core-web-vitals), 108 Vitest tests, 57 pytest tests (network blocked),
  43 pgTAP RLS assertions (`supabase/tests/`), CI on every push.

## Deploy for free (≈ 20 minutes)

All services below have free tiers that cover a hackathon and a small city launch.

### 1. Supabase project
1. Create a project at [supabase.com](https://supabase.com) (region: Mumbai `ap-south-1`).
2. **Run migrations** — either with the CLI:
   ```bash
   npm i -g supabase            # or: brew install supabase/tap/supabase
   supabase login
   supabase link --project-ref <your-project-ref>
   supabase db push             # applies supabase/migrations/0001…0015 in order
   ```
   or paste each file from `supabase/migrations/` into **SQL Editor** in order (0001 → 0015) and run it.
   0009 adds account settings to profiles, 0010 the `landing_stats()` function, 0011 the reopen tracker
   (`restaurant_clearance` view; a later clean inspection or a verified fix clears a suspension).
   0012 adds open/closed check-ins (`POST /api/checkins`, 6-hour per-user limit, open-while-suspended alert),
   0013 the `cleared`/`reopened` categories, 0014 clearance by an authority lift, and 0015 suspension-revocation
   orders (`POST /api/owner/revocation-order`, decided via `POST /api/staff/revocation-order` by an inspector or admin).
   The UI is translated into English, Hindi, Telugu and Urdu (RTL); the language is the `sp_locale` cookie.
3. **Seed** real Hyderabad data: paste `supabase/seed.sql` into the SQL Editor and run it
   (or `psql "$DATABASE_URL" -f supabase/seed.sql`).
4. **Auth → URL configuration**: Site URL `https://<your-app>.vercel.app`; add redirect URL
   `https://<your-app>.vercel.app/auth/callback` (sign-up confirmation, magic links, password recovery and email
   change all land there). Keep the Email provider enabled, require email confirmation, and set the minimum
   password length to 8. The free built-in mailer sends only a few emails per hour; add custom SMTP for real use.
5. **Project Settings → API**: copy the Project URL, the `anon` key and the `service_role` key.
6. Make yourself admin after your first sign-in:
   ```sql
   update public.profiles set role = 'admin'
   where id = (select id from auth.users where email = 'you@example.com');
   ```
   Admins can then promote inspectors and moderators with `select public.admin_set_role('<user-id>', 'inspector');`.

### 2. Vercel
1. Push this repository to GitHub, then **Vercel → Add New → Project → Import** it (framework: Next.js).
2. Add environment variables (all documented in `.env.example`):
   `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SITE_URL`,
   `SUPABASE_SERVICE_ROLE_KEY`, `IP_HASH_SALT` and `CRON_SECRET` (each `openssl rand -hex 32`),
   `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`.
3. Deploy. Without the Supabase variables the site still deploys, in demo mode.

### 3. GitHub Actions secrets (news pipeline + alerts)
**Settings → Secrets and variables → Actions → New repository secret**:

| Secret | Value |
|---|---|
| `SUPABASE_URL` | Supabase Project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase `service_role` key |
| `GROQ_API_KEY` | [console.groq.com](https://console.groq.com) (free) |
| `GEMINI_API_KEY` | [aistudio.google.com](https://aistudio.google.com) (free, fallback) |
| `CRON_SECRET` | same value as in Vercel |
| `SITE_URL` | `https://<your-app>.vercel.app` |

Optional repository **variable** `OFFICIAL_FEEDS`: comma-separated https RSS URLs of official
Commissioner of Food Safety / GHMC releases. Then **Actions → News pipeline → Run workflow** with
*dry_run* ticked to check the output, and once more without it. The schedule runs every 6 hours.
Also enable **Secret scanning** and **Push protection** under *Code security*.

### 4. Cloudflare Turnstile (recommended before launch)
Cloudflare dashboard → **Turnstile → Add widget** → hostname `<your-app>.vercel.app`, mode *Managed* → put the
site key in `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and the secret in `TURNSTILE_SECRET_KEY` on Vercel → redeploy, and
enable CAPTCHA protection in Supabase Auth with the same secret.
With **neither** key set the captcha is skipped (one server warning) and rate limits, CSRF checks and email
confirmation remain the protection; setting only one of the two keys fails closed (503). See `SECURITY.md`.

### 5. Optional extras
- **Upstash Redis** (shared rate limits): create a Redis database at [upstash.com](https://upstash.com), set
  `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`.
- **Telegram alerts + `/score` bot**: create a bot with @BotFather, set `TELEGRAM_BOT_TOKEN` and a random
  `TELEGRAM_WEBHOOK_SECRET`, then register the webhook:
  ```bash
  curl "https://api.telegram.org/bot$TELEGRAM_BOT_TOKEN/setWebhook" \
    -d url=https://<your-app>.vercel.app/api/telegram/webhook -d secret_token=$TELEGRAM_WEBHOOK_SECRET
  ```
- **Email alerts**: verify a domain on [resend.com](https://resend.com), set `RESEND_API_KEY` and `ALERTS_FROM_EMAIL`.

## Local development

```bash
git clone <repo> && cd safeplate
npm ci
npm run dev                       # http://localhost:3000 — demo mode, no setup needed

# with a local Supabase stack (Docker required)
supabase start                    # prints the local URL and keys
supabase db reset                 # migrations + seed
supabase test db                  # pgTAP RLS tests
cp .env.example .env.local        # fill NEXT_PUBLIC_SUPABASE_* and SUPABASE_SERVICE_ROLE_KEY from `supabase status`
npm run dev                       # magic-link emails arrive at http://127.0.0.1:54324

# checks
npm run lint && npm run typecheck && npm test && npm run build

# pipeline (Python 3.11)
cd pipeline
python -m venv .venv && . .venv/bin/activate
pip install --require-hashes -r requirements-dev.txt
python -m pytest
GROQ_API_KEY=... python -m safeplate_pipeline --dry-run   # matches against data/seed.json, writes nothing

# browser smoke test
npm run build && npx next start -p 3123 &
pip install playwright && playwright install chromium
python tests/smoke/smoke_test.py --base http://localhost:3123 --shots /tmp/shots
```

## 3-minute demo script

| Time | Show | Say |
|---|---|---|
| 0:00 | Home page | "Hyderabad's food-safety task force finds cockroaches and rotten meat every week — and nobody remembers by Sunday. SafePlate remembers." |
| 0:20 | Search "Shah Ghouse" → profile | Score seal, band, confidence. Open the breakdown: each deduction = severity × trust × time decay, with the cited article one click away. |
| 0:50 | Timeline trust badges | "Verified means an official source; Alleged news counts one-fifth as much until a second publisher corroborates it." |
| 1:10 | `/report` | Photo + location: the EXIF GPS is checked against the premises, duplicates are blocked, the report waits for a moderator, GPS is stripped before publishing. |
| 1:35 | `/owner` | The business replies, uploads proof of pest control — score recovers 30 % on approval, 60 % after re-inspection — or appeals with a 7-day SLA. Print the QR sticker. |
| 2:00 | `/inspector` | "Inspect next" queue ranks places by risk; an outbreak cluster (3 sickness reports, 2 km, 48 h) jumps to the top and alerts inspectors on Telegram. |
| 2:25 | GitHub Actions → News pipeline | Runs every 6 h: Google News + official feeds → Groq extracts strict JSON → fuzzy match → Alleged until corroborated. |
| 2:45 | Switch to తెలుగు; `/api-docs` | Telugu, Hindi, Urdu; open data API under CC BY 4.0. "Free to run, open to everyone." |

## Judge Q&A

**Isn't this defamatory?** Every item states its source and its trust tier; we publish only what authorities
or named publishers reported, worded neutrally ("Reported by …"). Allegations carry 20 % weight and fade
with a 90-day time constant. Owners get a right of reply, corrective-action credit and an appeal that a
moderator must answer within 7 days (upheld ⇒ retracted, kept in the audit log). A takedown/grievance form has
a 72-hour SLA. Public interest + truth + right of reply is the standard responsible newsrooms use.

**What stops fake reports?** Sign-in, Cloudflare Turnstile, 5 reports per hour per user, server-side SHA-256 and
perceptual-hash duplicate checks, EXIF GPS compared with the premises, mandatory moderation before
publication, low weight for anything not corroborated, and outbreak detection that requires a geographic
cluster. Reporters can't write to the database directly — RLS forbids it.

**How fresh is the data?** The pipeline runs every 6 hours and inspectors' field logs land instantly as
Verified signals. Scores are computed at read time, so decay is always current. Each profile shows its
confidence and the date of the last official record, and followers get alerts within hours.

**Will it scale?** Read paths are a cached public API and an indexed Postgres view (PostGIS GIST indexes); the
free tiers cover a hackathon and a city launch. Scaling to all of Telangana means more feeds and a paid
Supabase tier — no architecture change. Rate limits move to Upstash for multi-instance consistency.

**Why trust the LLM?** We don't: it only proposes structured facts from an article. Its output is validated
against a closed schema, the citation is always the URL we fetched, trust tiers are computed by the database,
and ambiguous restaurant matches are dropped rather than guessed.

## Licence

[MIT](LICENSE) © 2026 Mukassir Ahmed Farooqui. Restaurant data compiled under CC BY 4.0; facts belong to their
cited sources.
