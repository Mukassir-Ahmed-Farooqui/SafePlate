-- Reopen tracker, part 2 (extends 0011). A suspension is now cleared by the earliest of:
--   1. a later clean inspection (inspection_pass)                                   [0011]
--   2. a verified corrective action on the suspension                                [0011]
--   3. a 'cleared' signal on or after the suspension date whose trust tier is at least as strong as the
--      suspension's own tier, so a single news report cannot clear an officially recorded suspension.
-- A 'reopened' signal ("open again", with no authority action) never clears anything; the view only reports the
-- latest one as reopen_reported_on so profiles can say "reported reopened, not confirmed".
-- Mirrored in src/lib/signals/suspension.ts (tests/suspension.test.ts). Idempotent.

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
    when 'cleared' then 0
    when 'reopened' then 0
  end::numeric
$$;

-- Same columns as 0011 in the same order (create or replace view only appends), plus reopen_reported_on.
create or replace view public.restaurant_clearance with (security_invoker = on) as
select s.restaurant_id, s.id as suspension_id, s.status, s.observed_on as suspended_on,
       least(
         (select min(p.observed_on) from public.signals p
           where p.restaurant_id = s.restaurant_id and p.category = 'inspection_pass'
             and p.status <> 'retracted' and p.observed_on > s.observed_on),
         (select min((coalesce(c.reviewed_at, c.created_at) at time zone 'Asia/Kolkata')::date) from public.corrective_actions c
           where c.signal_id = s.id and c.status = 'verified'),
         (select min(l.observed_on) from public.signals l
           where l.restaurant_id = s.restaurant_id and l.category = 'cleared'
             and l.status <> 'retracted' and l.observed_on >= s.observed_on
             and (case l.trust_tier when 'verified' then 3 when 'corroborated' then 2 else 1 end)
                 >= (case s.trust_tier when 'verified' then 3 when 'corroborated' then 2 else 1 end))
       ) as cleared_on,
       (select max(o.observed_on) from public.signals o
         where o.restaurant_id = s.restaurant_id and o.category = 'reopened'
           and o.status <> 'retracted' and o.observed_on >= s.observed_on) as reopen_reported_on
from public.signals s
where s.category = 'licence_suspended' and s.status <> 'retracted';

revoke all on public.restaurant_clearance from anon, authenticated;
grant select on public.restaurant_clearance to anon, authenticated, service_role;
