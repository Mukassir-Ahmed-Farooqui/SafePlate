-- News pipeline bookkeeping: every article URL the pipeline has already sent to the LLM, including the ones
-- that produced no signal, so a 6-hourly run never pays for (or re-imports) the same article twice.
-- Written only by the pipeline with the service role; never exposed through the Data API.
create table public.pipeline_seen (
  url text primary key check (url ~ '^https://' and char_length(url) <= 2000),
  outcome text not null check (outcome in ('imported', 'no_incident', 'unmatched', 'invalid')),
  seen_at timestamptz not null default now()
);
alter table public.pipeline_seen enable row level security;
revoke all on table public.pipeline_seen from anon, authenticated;
