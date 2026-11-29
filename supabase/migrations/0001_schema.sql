-- SafePlate Hyderabad — core schema
-- Every table has RLS enabled (policies live in 0003_security.sql). Default grants are revoked so
-- nothing is reachable through the Data API unless a later migration grants it explicitly.

create extension if not exists postgis with schema extensions;
create extension if not exists pgcrypto with schema extensions;

create schema if not exists private; -- helper functions, never exposed through the Data API
revoke all on schema private from public, anon, authenticated;

create type public.app_role as enum ('citizen', 'owner', 'inspector', 'moderator', 'admin');
create type public.trust_tier as enum ('verified', 'corroborated', 'alleged');
create type public.violation_category as enum (
  'pests', 'rotten', 'expired', 'dirty_storage', 'no_licence', 'licence_suspended',
  'notice', 'records', 'sickness', 'other', 'inspection_pass');
create type public.signal_status as enum ('active', 'under_appeal', 'resolved', 'retracted');
create type public.source_kind as enum ('official', 'news', 'social', 'review', 'citizen', 'business');
create type public.corrective_status as enum ('submitted', 'approved', 'verified', 'rejected');
create type public.review_status as enum ('pending', 'approved', 'rejected');
create type public.geo_check as enum ('pass', 'fail', 'no_exif');
create type public.appeal_status as enum ('open', 'upheld', 'rejected');
create type public.queue_item as enum ('citizen_report', 'business_response', 'corrective_action', 'claim', 'appeal', 'takedown');

-- ------------------------------------------------------------------ people
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.app_role not null default 'citizen',
  display_name text check (char_length(display_name) <= 60),
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------------ places
create table public.areas (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,60}$'),
  name text not null,
  centroid extensions.geography(point, 4326) not null
);

create table public.restaurants (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,120}$'),
  name text not null check (char_length(name) between 2 and 160),
  area_id uuid references public.areas (id),
  address text check (char_length(address) <= 300),
  cuisine text check (char_length(cuisine) <= 80),
  description text check (char_length(description) <= 1000),
  phone text check (phone ~ '^[0-9+ -]{6,20}$'),
  website text check (website ~ '^https://'),
  location extensions.geography(point, 4326) not null,
  location_precision text not null default 'exact' check (location_precision in ('exact', 'locality')),
  fssai_licence text check (fssai_licence ~ '^[0-9]{14}$'),
  is_caterer boolean not null default false,
  is_demo boolean not null default false,
  owner_id uuid references auth.users (id) on delete set null,
  claimed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index restaurants_location_gix on public.restaurants using gist (location);
create index restaurants_name_trgm on public.restaurants (lower(name));
create index restaurants_owner_idx on public.restaurants (owner_id);

-- ------------------------------------------------------------------ evidence
create table public.sources (
  id uuid primary key default gen_random_uuid(),
  kind public.source_kind not null,
  publisher text not null check (char_length(publisher) <= 160),
  url text not null unique check (url ~ '^https://'),
  title text check (char_length(title) <= 400),
  published_at date,
  fetched_at timestamptz not null default now()
);

create table public.inspections (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  inspector_id uuid not null references auth.users (id),
  inspected_on date not null default current_date check (inspected_on <= current_date),
  hygiene_score_pct smallint check (hygiene_score_pct between 0 and 100),
  findings jsonb not null default '[]'::jsonb check (jsonb_typeof(findings) = 'array'),
  verify_corrective_ids uuid[] not null default '{}',
  notes text check (char_length(notes) <= 2000),
  location extensions.geography(point, 4326),
  created_at timestamptz not null default now()
);

create table public.signals (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  category public.violation_category not null,
  trust_tier public.trust_tier not null default 'alleged',
  observed_on date not null check (observed_on <= current_date + 1),
  summary text not null check (char_length(summary) between 5 and 1000),
  status public.signal_status not null default 'active',
  authority text check (char_length(authority) <= 160),
  hygiene_score_pct smallint check (hygiene_score_pct between 0 and 100),
  inspection_id uuid references public.inspections (id) on delete set null,
  is_demo boolean not null default false,
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now()
);
create index signals_restaurant_idx on public.signals (restaurant_id, observed_on desc);

create table public.signal_sources (
  signal_id uuid not null references public.signals (id) on delete cascade,
  source_id uuid not null references public.sources (id) on delete cascade,
  primary key (signal_id, source_id)
);

create table public.citizen_reports (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  reporter_id uuid references auth.users (id) on delete set null,
  category public.violation_category not null check (category not in ('licence_suspended', 'notice', 'inspection_pass')),
  description text not null check (char_length(description) between 10 and 1500),
  is_sickness boolean not null default false,
  show_name boolean not null default false,
  reporter_display text not null default 'Anonymous' check (char_length(reporter_display) <= 60),
  photo_path text check (photo_path ~ '^report/[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp)$'),
  public_photo_path text,
  photo_sha256 text check (photo_sha256 ~ '^[0-9a-f]{64}$'),
  photo_dhash text check (photo_dhash ~ '^[0-9a-f]{16}$'),
  geo_check public.geo_check not null default 'no_exif',
  geo_distance_m integer,
  location extensions.geography(point, 4326) not null,
  ip_hash text,
  status public.review_status not null default 'pending',
  signal_id uuid references public.signals (id) on delete set null,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index citizen_reports_sha_uniq on public.citizen_reports (photo_sha256) where photo_sha256 is not null;
create index citizen_reports_sick_idx on public.citizen_reports (created_at) where is_sickness;
create index citizen_reports_location_gix on public.citizen_reports using gist (location);

-- ------------------------------------------------------------------ business side
create table public.claims (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  fssai_licence text not null check (fssai_licence ~ '^[0-9]{14}$'),
  evidence_path text check (evidence_path ~ '^claim/[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp|pdf)$'),
  status public.review_status not null default 'pending',
  reviewed_by uuid references auth.users (id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (restaurant_id, user_id)
);

create table public.business_responses (
  id uuid primary key default gen_random_uuid(),
  signal_id uuid not null references public.signals (id) on delete cascade,
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  author_id uuid references auth.users (id) on delete set null,
  body text not null check (char_length(body) between 10 and 2000),
  status text not null default 'pending' check (status in ('pending', 'published', 'rejected')),
  created_at timestamptz not null default now()
);

create table public.corrective_actions (
  id uuid primary key default gen_random_uuid(),
  signal_id uuid not null references public.signals (id) on delete cascade,
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  author_id uuid references auth.users (id) on delete set null,
  description text not null check (char_length(description) between 10 and 1500),
  proof_path text check (proof_path ~ '^corrective/[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp|pdf)$'),
  public_proof_path text,
  source_url text check (source_url ~ '^https://'),
  status public.corrective_status not null default 'submitted',
  reviewed_by uuid references auth.users (id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.appeals (
  id uuid primary key default gen_random_uuid(),
  signal_id uuid not null references public.signals (id) on delete cascade,
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  filed_by uuid not null references auth.users (id),
  grounds text not null check (char_length(grounds) between 20 and 3000),
  status public.appeal_status not null default 'open',
  filed_at timestamptz not null default now(),
  sla_due_at timestamptz not null default now() + interval '7 days',
  first_response_at timestamptz,
  resolved_at timestamptz,
  resolution text check (char_length(resolution) <= 2000)
);

-- ------------------------------------------------------------------ operations
create table public.moderation_queue (
  id uuid primary key default gen_random_uuid(),
  item_type public.queue_item not null,
  item_id uuid not null,
  restaurant_id uuid references public.restaurants (id) on delete cascade,
  status text not null default 'open' check (status in ('open', 'resolved')),
  sla_due_at timestamptz not null,
  assigned_to uuid references auth.users (id),
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  unique (item_type, item_id)
);

create table public.audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor_id uuid,
  action text not null,
  entity text not null,
  entity_id text,
  old_data jsonb,
  new_data jsonb
);

create table public.outbreak_alerts (
  id uuid primary key default gen_random_uuid(),
  report_ids uuid[] not null,
  restaurant_ids uuid[] not null,
  centroid extensions.geography(point, 4326) not null,
  window_start timestamptz not null,
  window_end timestamptz not null,
  report_count integer not null,
  status text not null default 'open' check (status in ('open', 'closed')),
  created_at timestamptz not null default now()
);

create table public.follows (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  restaurant_id uuid references public.restaurants (id) on delete cascade,
  area_id uuid references public.areas (id) on delete cascade,
  channel text not null default 'email' check (channel in ('email', 'telegram')),
  created_at timestamptz not null default now(),
  check ((restaurant_id is null) <> (area_id is null)),
  unique (user_id, restaurant_id, area_id, channel)
);

create table public.telegram_links (
  user_id uuid primary key references auth.users (id) on delete cascade,
  chat_id bigint unique,
  link_code_hash text,
  link_code_expires_at timestamptz,
  linked_at timestamptz
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('new_signal', 'outbreak', 'appeal_update', 'claim_update')),
  payload jsonb not null,
  sent_at timestamptz,
  attempts smallint not null default 0,
  created_at timestamptz not null default now()
);
create index notifications_unsent_idx on public.notifications (created_at) where sent_at is null;

create table public.takedown_requests (
  id uuid primary key default gen_random_uuid(),
  requester_name text not null check (char_length(requester_name) between 2 and 120),
  requester_email text not null check (requester_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  relationship text not null check (relationship in ('data_principal', 'business_owner', 'legal_representative', 'other')),
  target_url text not null check (char_length(target_url) <= 500),
  reason text not null check (char_length(reason) between 20 and 4000),
  status text not null default 'received' check (status in ('received', 'actioned', 'declined')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create table public.pipeline_runs (
  id uuid primary key default gen_random_uuid(),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  items_seen integer not null default 0,
  items_upserted integer not null default 0,
  errors jsonb not null default '[]'::jsonb
);

-- RLS on EVERY table, and no implicit grants.
do $$
declare t text;
begin
  foreach t in array array['profiles','areas','restaurants','sources','inspections','signals','signal_sources',
    'citizen_reports','claims','business_responses','corrective_actions','appeals','moderation_queue','audit_log',
    'outbreak_alerts','follows','telegram_links','notifications','takedown_requests','pipeline_runs']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from anon, authenticated', t);
  end loop;
end $$;
