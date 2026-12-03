# Security — SafePlate Hyderabad

## Reporting a vulnerability

Report privately through GitHub: **Security → Report a vulnerability** on this repository (private
vulnerability reporting). Do not open a public issue for a security problem. Expect an acknowledgement within
72 hours and a fix or mitigation plan within 7 days for High/Critical issues. Content complaints (a wrong or
defamatory listing) go through the in-app `/takedown` form instead, which has a 72-hour SLA.

## Threat model

| Asset | Threat | Primary controls |
|---|---|---|
| Restaurant reputations (score, signals) | Fake or malicious reports, review-bombing, LLM-fabricated allegations, defamation | Trust tiers derived in SQL (never by clients or the LLM); Alleged weight 0.2; citizen reports are `pending` until a moderator approves; Turnstile + 5 reports/h/user; SHA-256 + dHash duplicate checks; EXIF geo-check; right of reply, corrective actions, appeals with 7-day SLA; append-only audit log; takedown form |
| Reporter privacy (identity, IP, location) | Doxxing reporters, GPS leak from photos | No raw IPs (salted SHA-256 only); reporter shown as "Anonymous" unless opted in; public view exposes no reporter id/IP hash/raw path; public coordinates rounded to ~100 m; public photos are metadata-stripped copies made only after approval |
| Privileged roles (owner, inspector, moderator, admin) | Privilege escalation, IDOR | `profiles.role` has no client UPDATE grant (column grant on `display_name` only); `admin_set_role` is admin-only and cannot self-modify; every portal is gated in `proxy.ts` **and** re-checked in pages/routes; RLS policies scope owners to restaurants they own |
| Database | Direct Data API abuse with the public anon key | RLS on every table, default grants revoked, explicit grant + policy pairs (`0003_security.sql`); `private` schema not exposed; SECURITY DEFINER functions pin `search_path = ''` and re-check the caller's role; pgTAP tests in `supabase/tests/` |
| Evidence storage | Malware/HTML upload, path traversal, reading others' evidence | Server-chosen paths `<purpose>/<uid>/<uuid>.<ext>`; private `evidence-raw` bucket (staff-read only), 5 MB + MIME allow-list on the bucket; magic-byte sniffing; ownership check by path prefix; SVG never accepted |
| Sessions | CSRF, open redirect, session fixation | Supabase SSR cookies (SameSite=Lax); state-changing routes accept only exact `application/json` and refuse `Sec-Fetch-Site: cross-site`; sign-out is POST + Origin check; `safeNextPath` allows same-origin relative paths only; `getUser()` (server-verified) everywhere, never `getSession()` alone |
| Secrets | Leakage, weak defaults | Server env validated with zod; blank and `change-me…` placeholder values count as unset; cron/webhook checks fail closed; Turnstile fails closed when half-configured and is skipped (pre-production) when neither key is set; constant-time secret comparison; service-role key server-only (`server-only` import guard) |
| News pipeline | Prompt injection via article text, SSRF/XML attacks, key leakage | LLM output parsed against a closed schema; citation is always the fetched URL; tier never read from the model; official = allow-listed feed **and** government domain; `defusedxml`; https-only feeds, 2 MB cap, timeouts; Gemini key in a header (not the query string); errors never echo request data |
| Supply chain | Compromised or vulnerable dependency, malicious install script | Exact pins + committed lockfiles; `ignore-scripts=true`; pip `--require-hashes`; Dependabot weekly with a 7-day cooldown; CI `npm audit`; least-privilege workflow `permissions` |
| Availability | Scraping, brute force, spam | Rate limits per user/IP (Upstash when configured, in-memory fallback that never fails open); public API capped at 100 rows/page, 60 req/min/IP; CDN caching on public API |

## Controls by layer

- **Edge / headers**: per-request CSP nonce with `strict-dynamic`, `frame-ancestors 'none'`, `object-src 'none'`,
  HSTS preload, `nosniff`, `X-Frame-Options: DENY`, strict Referrer-Policy and Permissions-Policy, COOP.
- **API**: every write goes through `writeRoute()` — demo guard → required secrets → verified session → role →
  rate limit → 32 KB JSON cap → strict zod schema (unknown keys rejected). Errors return a generic message
  and a reference id; details are logged server-side only.
- **Database**: RLS everywhere; workflows (moderation, claims, appeals, inspections → verified signals,
  outbreak detection, follower notifications) are SQL functions/triggers, so the same rules apply to every client.
- **Pipeline**: runs in GitHub Actions with repository secrets; writes with the service-role key only the
  `sources`, `signals`, `signal_sources`, `pipeline_seen` and `pipeline_runs` tables; never creates restaurants.

## Review findings (2026-11-29)

Formal review of auth, RLS migrations, API routes, uploads, the pipeline and dependencies, following
`.claude/skills/tob-sharp-edges.md` and `.claude/skills/tob-supply-chain-risk-auditor.md`.

### Fixed

| # | Severity | Finding | Fix | Verified by |
|---|---|---|---|---|
| 1 | High | **Open redirect after login.** `safeNextPath` rejected `//` and `/\` but not control characters. WHATWG URL parsing strips tab/CR/LF, so `next=/%09/evil.com` resolved to `https://evil.com/` in `/auth/callback` (magic-link landing) and the login form. | Reject control characters and backslashes, then require the resolved URL to stay on the same origin (`src/lib/auth/roles.ts`). | `tests/security.test.ts` "blocks open redirects that URL parsers normalise" |
| 2 | High (privacy) | **GPS could survive "metadata stripping" of JPEGs.** The stripper copied everything from the first SOS marker to the end of the file, including data after EOI — where phones append MPF secondary images carrying their own EXIF/GPS — and kept every APPn except APP1/APP13. Approved public photos could leak a reporter's location. | Parse scan data marker-by-marker, stop at EOI, keep only APP0 (JFIF), APP2 `ICC_PROFILE` and APP14 (Adobe); drop all other APPn and COM; reject JPEGs without EOI (`src/lib/security/imageMeta.ts`). | `tests/security.test.ts` "drops JPEG data after EOI…" (progressive scans, byte stuffing and restart markers preserved) |
| 3 | Medium | **CSRF defence relied on a substring match.** `readJson` accepted any `Content-Type` containing `application/json`, e.g. `text/plain; x=application/json`, which is CORS-safelisted and can be sent cross-site without a preflight. SameSite=Lax cookies blocked exploitation in current browsers; the second layer was ineffective. | Compare the exact MIME essence and refuse `Sec-Fetch-Site: cross-site` (`src/lib/server/api.ts`). | `tests/api-json.test.ts` |
| 4 | Medium | **Placeholder secrets accepted.** `.env.example` placeholders (`CRON_SECRET`, `IP_HASH_SALT`) met the 16-character minimum, so a copied example file would run with a publicly known cron secret. | `change-me…` values are treated as unset, so cron returns 401 and writes return 503 (`src/lib/server/env.ts`). | `tests/env.test.ts` |
| 5 | Low (tooling) | **Lint did not run.** ESLint 9 ignores `.eslintrc.json`, so `npm run lint` failed before checking any file. | Flat config `eslint.config.mjs` (Next core-web-vitals + TypeScript); 4 errors and 2 warnings resolved. | `npm run lint` → 0 problems |

The new pipeline was written against the same checklist (closed LLM output schema, fixed citation, tier
never from the model, official = feed allow-list ∧ government domain, `defusedxml`, https-only, response
size cap, keys in headers, config errors exit 2 instead of silently skipping). Its 57 pytest cases run with
sockets blocked.

### Accepted risks

| Risk | Why accepted | Mitigation / next step |
|---|---|---|
| **`exifr` 7.1.3** — last release 2021-08-05, one npm maintainer, parses untrusted uploads server-side. `npm audit` and OSV report no advisories. | Only GPS/EXIF/TIFF blocks are parsed (XMP, ICC, IPTC, JFIF disabled); input is ≤5 MB and magic-byte-checked first; parse errors degrade to `no_exif`; the output only feeds the geo-check and is never published. | Replace with a minimal in-repo TIFF GPS reader if it needs changes; Dependabot watches it. |
| `defusedxml` 0.7.1 — last release 2021. | Small, widely used, purpose is safety; no advisories (OSV). | Revisit if Python's stdlib gains equivalent defaults. |
| GitHub Actions pinned to major tags (`@v4`, `@v5`), not commit SHAs. | Project decision for readability; workflows have `contents: read` only and `persist-credentials: false`; no third-party actions beyond `actions/*`. | Pin to SHAs before handling production secrets beyond this scope; Dependabot updates actions weekly. |
| `clientIp()` falls back to `X-Forwarded-For` off Vercel, which a client can spoof to dodge IP-keyed limits (public API, takedown form). | Vercel sets `x-real-ip` itself; writes by signed-in users are limited per user id, not IP. | Deploy on Vercel or behind a proxy that overwrites the header. |
| In-memory rate limits are per serverless instance when Upstash is not configured. | Never fails open; free tier works without Redis. | Configure Upstash for production. |
| **Pre-production: Cloudflare Turnstile is not configured.** With both `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` unset, the captcha is skipped on sign-in, sign-up, reports and takedowns (one server warning per instance). Supabase Auth CAPTCHA protection is also off. | Project decision (2026-12-02) so the live site is usable before keys exist. Remaining protection: per-user/per-IP rate limits, exact `application/json` + `Sec-Fetch-Site` CSRF checks, confirmed email before reporting, moderation before publication. Setting only one of the two keys still fails closed (503). | Create a Turnstile widget, set both keys in Vercel and enable CAPTCHA in Supabase Auth before launch; `tests/turnstile.test.ts` covers both paths. |
| Sybil accounts (magic-link sign-up is free). | Turnstile, per-user limits, moderation before publication, low Alleged weight. | Add phone/OTP verification if abuse appears. |
| Near-duplicate photo check uses a client-computed dHash. | Best-effort only; exact duplicates use a server-computed SHA-256 with a unique index. | Compute dHash server-side if a decoder dependency becomes acceptable. |
| News-based Alleged signals can be wrong (an inaccurate or fabricated article indexed by Google News). | Shown as "Alleged" with the citation, weight 0.2, decays with a 90-day time constant; owners can reply and appeal; takedown form; moderators can retract. | Monitor `pipeline_runs`; keep official feeds configured. |
| PNG/WebP stripping removes known metadata chunks (`eXIf`, `tEXt`, `zTXt`, `iTXt`, `tIME`, `EXIF`, `XMP `) but keeps unknown ancillary chunks. | No mainstream camera writes GPS to other chunk types. | Switch to an allow-list if a decoder dependency becomes acceptable. |
| CSP `style-src 'unsafe-inline'`. | Required by Leaflet and Radix inline styles; scripts remain nonce-only. | — |
| `detect_outbreaks()` runs on each sickness report and scans the 48 h window (quadratic in report count). | Bounded by Turnstile and per-user limits. | Move to the cron if volumes grow. |
| pgTAP RLS tests (`supabase/tests/001_rls.test.sql`, 32 assertions) are not run in CI and were not executed during this review (no Postgres in the review environment). | They need the Supabase CLI + Docker. | Run `supabase start && supabase test db` before each release; add a CI job with `supabase/setup-cli`. |

## Migrations 0012-0015 (2026-12-03)

- `0012` check-ins: RLS on, `revoke all`; inserts only through `POST /api/checkins` (`writeRoute()`: verified session, rate limit, strict zod), geo-checked against the outlet, one per user per outlet per 6 hours. Signed-out requests get 401. Photos go to the private bucket and are never published; reporter identity and location are never public.
- `0013`/`0014` `cleared`/`reopened` categories: a suspension is cleared only by an authority lift or a verified inspection; a reported reopening never clears it.
- `0015` revocation orders: owners upload via `POST /api/owner/revocation-order`; only an inspector or admin can approve via `POST /api/staff/revocation-order`, and approval requires an `https://` official source URL. The decision runs in `public.decide_revocation_order`, a `SECURITY DEFINER` function (`search_path = ''`) that re-checks the inspector/admin role.

## Supply-chain audit summary (2026-11-29)

The skill's collector scripts are not vendored in this repository, so figures below come from `npm audit`,
the lockfile, the npm registry and the OSV API.

- **npm**: 593 lockfile packages, all resolved from `registry.npmjs.org`, all with integrity hashes;
  `npm audit`: 0 vulnerabilities (prod and dev). One package declares an install script: `fsevents`
  (optional, macOS-only); `.npmrc` sets `ignore-scripts=true` and the build does not need install scripts.
- **Single-publisher direct dependencies** (npm maintainers list = 1): `class-variance-authority`, `clsx`,
  `exifr`, `lucide-react`, `react-leaflet`, `server-only`, `tailwind-merge`, `zod`, `tailwindcss-animate`,
  `autoprefixer`, `postcss` and the `@types/*` packages. Account takeover of one publisher would affect the
  next upgrade; exact pins plus the Dependabot cooldown give a review window.
- **Fresh releases**: `lucide-react` 1.83.0 was published 2026-11-28, the day before this audit. Dependabot's
  `cooldown: 7 days` keeps future proposals from landing on day-zero releases.
- **Majors behind latest** (deliberate): eslint 9 (10 available, `eslint-config-next` targets 9),
  tailwindcss 3 (4 available, config format differs), typescript 5.9 (7.0 available), `@types/node` 22
  (matches the Node 22 runtime).
- **PyPI**: 14 pinned packages in `pipeline/requirements-dev.txt` (9 runtime), every one hash-locked;
  OSV: 0 advisories. Runtime deps: `httpx`, `rapidfuzz`, `defusedxml` (+ transitive `anyio`, `certifi`,
  `h11`, `httpcore`, `idna`, `typing-extensions`).

## Secret scanning

- Enable **Settings → Code security → Secret scanning** and **Push protection** on the GitHub repository.
- `.gitignore` excludes every `.env*` file except `.env.example`, which contains placeholders only.
- No secret is needed to build or test: CI builds in demo mode, and pytest blocks sockets.
- Runtime secrets live in Vercel environment variables and GitHub Actions repository secrets only. Rotate the
  Supabase service-role key, `CRON_SECRET` and the Telegram webhook secret immediately if any is exposed.
