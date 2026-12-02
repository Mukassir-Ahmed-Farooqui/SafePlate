-- Headline numbers for the landing page, in one round trip. SECURITY INVOKER: callers only count rows RLS
-- already lets them read (anon sees no retracted signals). Fictional [Demo] rows are excluded. Idempotent.
create or replace function public.landing_stats()
returns json language sql stable security invoker set search_path = '' as $$
  select json_build_object(
    'restaurants', (select count(*) from public.restaurants r where not r.is_demo),
    'signals', (select count(*) from public.signals s where not s.is_demo and s.status <> 'retracted'),
    'suspensions_this_month', (select count(distinct s.restaurant_id) from public.signals s
        where not s.is_demo and s.status <> 'retracted' and s.category = 'licence_suspended'
          and s.observed_on >= date_trunc('month', now() at time zone 'Asia/Kolkata')::date),
    'sources', (select count(distinct ss.source_id) from public.signal_sources ss
        join public.signals s on s.id = ss.signal_id where not s.is_demo and s.status <> 'retracted'),
    'latest_on', (select max(s.observed_on) from public.signals s where not s.is_demo and s.status <> 'retracted')
  )
$$;
revoke all on function public.landing_stats() from public;
grant execute on function public.landing_stats() to anon, authenticated, service_role;
