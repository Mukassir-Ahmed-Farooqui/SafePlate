-- SafePlate Score = 100 − Σ severity × trust_weight × e^(−days/90) × (1 − corrective_recovery)
-- MIRRORED in src/lib/scoring/constants.ts — tests/sql-mirror.test.ts asserts the numbers match.

create or replace function public.category_severity(c public.violation_category)
returns numeric language sql immutable parallel safe set search_path = '' as $$
  select case c
    when 'pests' then 10
    when 'rotten' then 10
    when 'expired' then 7
    when 'dirty_storage' then 5
    when 'no_licence' then 4
    when 'licence_suspended' then 15
    when 'notice' then 3
    when 'records' then 2
    when 'sickness' then 8
    when 'other' then 3
    when 'inspection_pass' then 0
  end::numeric
$$;

create or replace function public.trust_weight(t public.trust_tier)
returns numeric language sql immutable parallel safe set search_path = '' as $$
  select case t when 'verified' then 1.0 when 'corroborated' then 0.6 when 'alleged' then 0.2 end::numeric
$$;

create or replace function public.corrective_recovery(s public.corrective_status)
returns numeric language sql immutable parallel safe set search_path = '' as $$
  select case s when 'approved' then 0.3 when 'verified' then 0.6 else 0 end::numeric
$$;

create or replace function public.score_breakdown(p_restaurant uuid, p_as_of timestamptz default now())
returns table (
  signal_id uuid, category public.violation_category, trust_tier public.trust_tier,
  severity numeric, trust_weight numeric, days_ago integer, decay numeric, recovery numeric, deduction numeric)
language sql stable security invoker set search_path = '' as $$
  select s.id, s.category, s.trust_tier,
         public.category_severity(s.category),
         public.trust_weight(s.trust_tier),
         d.days,
         round(exp(-d.days / 90.0)::numeric, 4),
         coalesce(r.recovery, 0),
         round((public.category_severity(s.category) * public.trust_weight(s.trust_tier)
                * exp(-d.days / 90.0) * (1 - coalesce(r.recovery, 0)))::numeric, 3)
  from public.signals s
  cross join lateral (select greatest(0, ((p_as_of at time zone 'UTC')::date - s.observed_on))::integer as days) d
  left join lateral (
    select max(public.corrective_recovery(ca.status)) as recovery
    from public.corrective_actions ca where ca.signal_id = s.id) r on true
  where s.restaurant_id = p_restaurant and s.status in ('active', 'under_appeal', 'resolved')
  order by 9 desc
$$;

create or replace function public.safeplate_score(p_restaurant uuid, p_as_of timestamptz default now())
returns numeric language sql stable security invoker set search_path = '' as $$
  select round(greatest(0, least(100, 100 - coalesce(sum(b.deduction), 0))), 1)
  from public.score_breakdown(p_restaurant, p_as_of) b
$$;

-- One row per restaurant, used by the map, lists and the open-data API. security_invoker => RLS applies.
create or replace view public.restaurant_scores with (security_invoker = on) as
select r.id, r.slug, r.name, a.name as area, a.slug as area_slug, r.cuisine, r.is_caterer, r.is_demo,
       r.location_precision, r.owner_id is not null as claimed,
       extensions.st_y(r.location::extensions.geometry) as lat,
       extensions.st_x(r.location::extensions.geometry) as lng,
       public.safeplate_score(r.id) as score,
       (select count(*) from public.signals s where s.restaurant_id = r.id and s.status <> 'retracted') as signal_count,
       (select max(s.observed_on) from public.signals s where s.restaurant_id = r.id and s.trust_tier = 'verified') as last_official_on,
       exists (select 1 from public.signals s where s.restaurant_id = r.id and s.category = 'licence_suspended'
               and s.status = 'active' and s.observed_on > current_date - 180
               and not exists (select 1 from public.signals p where p.restaurant_id = r.id
                               and p.category = 'inspection_pass' and p.observed_on > s.observed_on)) as active_suspension
from public.restaurants r
left join public.areas a on a.id = r.area_id;
