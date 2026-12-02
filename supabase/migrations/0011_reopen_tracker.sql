-- Reopen tracker. A licence suspension is cleared by the first later clean inspection (inspection_pass) or by
-- a corrective action on that suspension that an inspector verified. Cleared suspensions stop counting as
-- "active", so the red badge and the forced high-risk band go away; profiles show when it was cleared.
-- Kept in SQL so every client (web, API, inspector queue) agrees. Idempotent.

create or replace view public.restaurant_clearance with (security_invoker = on) as
select s.restaurant_id, s.id as suspension_id, s.status, s.observed_on as suspended_on,
       least(
         (select min(p.observed_on) from public.signals p
           where p.restaurant_id = s.restaurant_id and p.category = 'inspection_pass'
             and p.status <> 'retracted' and p.observed_on > s.observed_on),
         (select min((coalesce(c.reviewed_at, c.created_at) at time zone 'Asia/Kolkata')::date) from public.corrective_actions c
           where c.signal_id = s.id and c.status = 'verified')
       ) as cleared_on
from public.signals s
where s.category = 'licence_suspended' and s.status <> 'retracted';

revoke all on public.restaurant_clearance from anon, authenticated;
grant select on public.restaurant_clearance to anon, authenticated, service_role;

-- Same columns as 0002 in the same order (create or replace view only allows appending), plus
-- last_suspended_on and cleared_on for the most recent suspension.
create or replace view public.restaurant_scores with (security_invoker = on) as
select r.id, r.slug, r.name, a.name as area, a.slug as area_slug, r.cuisine, r.is_caterer, r.is_demo,
       r.location_precision, r.owner_id is not null as claimed,
       extensions.st_y(r.location::extensions.geometry) as lat,
       extensions.st_x(r.location::extensions.geometry) as lng,
       public.safeplate_score(r.id) as score,
       (select count(*) from public.signals s where s.restaurant_id = r.id and s.status <> 'retracted') as signal_count,
       (select max(s.observed_on) from public.signals s where s.restaurant_id = r.id and s.trust_tier = 'verified') as last_official_on,
       exists (select 1 from public.restaurant_clearance c
               where c.restaurant_id = r.id and c.status = 'active' and c.cleared_on is null
                 and c.suspended_on > current_date - 180) as active_suspension,
       latest.suspended_on as last_suspended_on,
       latest.cleared_on
from public.restaurants r
left join public.areas a on a.id = r.area_id
left join lateral (select c.suspended_on, c.cleared_on from public.restaurant_clearance c
                   where c.restaurant_id = r.id order by c.suspended_on desc limit 1) latest on true;
