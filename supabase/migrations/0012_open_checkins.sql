-- "Is it open?" check-ins and the "possibly operating while suspended" alert.
--
-- A signed-in user with a confirmed email taps Open or Closed on a profile while standing at the outlet
-- (within 150 m, or 500 m when the pin only marks the locality). One check-in per user per outlet per 6 hours.
-- Check-ins NEVER touch signals, the score or the trust tier: they live in their own table and are shown only as
-- aggregates ("Seen open by 3 people in the last 24 h"). No user id, location or photo is ever public.
--
-- When an outlet has a live, uncleared suspension and two or more distinct people checked it in as open within
-- 48 hours, it appears in public.open_while_suspended; the first such check-in also queues it for moderators and
-- inspectors and lifts it in the inspect-next ranking. All of this is SQL, not the LLM. Idempotent.

alter type public.queue_item add value if not exists 'open_while_suspended';

create table if not exists public.checkins (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  is_open boolean not null,
  -- Private evidence only (evidence-raw bucket, staff-read). Never copied to the public bucket.
  photo_path text check (photo_path ~ '^checkin/[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp)$'),
  -- How far from the pin the device said it was. The device position itself is not stored.
  distance_m integer not null check (distance_m between 0 and 500),
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists checkins_restaurant_idx on public.checkins (restaurant_id, created_at desc);
create index if not exists checkins_user_idx on public.checkins (user_id, restaurant_id, created_at desc);

-- No client grants at all: writes go through record_checkin(), reads through the aggregate views below.
alter table public.checkins enable row level security;
revoke all on table public.checkins from anon, authenticated;

-- Errors use SQLSTATEs the API maps to messages: SP404 unknown outlet, SP422 too far away, SP429 too soon.
create or replace function public.record_checkin(p_restaurant uuid, p_is_open boolean, p_lat double precision,
                                                 p_lng double precision, p_photo_path text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  r record;
  dist double precision;
  new_id uuid;
begin
  if uid is null then raise exception 'sign in first' using errcode = '42501'; end if;
  if not exists (select 1 from auth.users u where u.id = uid and u.email_confirmed_at is not null) then
    raise exception 'confirm your email first' using errcode = '42501';
  end if;
  if p_is_open is null or p_lat is null or p_lng is null or p_lat not between -90 and 90 or p_lng not between -180 and 180 then
    raise exception 'location required' using errcode = '22023';
  end if;
  if p_photo_path is not null and (p_photo_path !~ '^checkin/[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp)$'
                                   or split_part(p_photo_path, '/', 2) <> uid::text) then
    raise exception 'that upload does not belong to you' using errcode = '42501';
  end if;

  select x.location, x.location_precision, x.is_demo into r from public.restaurants x where x.id = p_restaurant;
  if not found then raise exception 'restaurant not found' using errcode = 'SP404'; end if;
  dist := extensions.st_distance(r.location, extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography);
  if dist > (case when r.location_precision = 'locality' then 500 else 150 end) then
    raise exception 'too far from the outlet' using errcode = 'SP422';
  end if;

  -- Serialise per user and outlet so two quick taps cannot both pass the 6-hour check.
  perform pg_advisory_xact_lock(hashtextextended(uid::text || ':' || p_restaurant::text, 0));
  if exists (select 1 from public.checkins c where c.user_id = uid and c.restaurant_id = p_restaurant
             and c.created_at > now() - interval '6 hours') then
    raise exception 'one check-in per outlet every 6 hours' using errcode = 'SP429';
  end if;

  insert into public.checkins (restaurant_id, user_id, is_open, photo_path, distance_m, is_demo)
  values (p_restaurant, uid, p_is_open, p_photo_path, round(dist)::integer, r.is_demo)
  returning id into new_id;
  return new_id;
end $$;
revoke all on function public.record_checkin(uuid, boolean, double precision, double precision, text) from public, anon;
grant execute on function public.record_checkin(uuid, boolean, double precision, double precision, text) to authenticated;

-- Public aggregates. Runs as owner (like public_reports) and exposes counts of distinct people only.
create or replace view public.checkin_summary with (security_barrier = on) as
select c.restaurant_id,
       count(distinct c.user_id) filter (where c.is_open and c.created_at > now() - interval '24 hours')::integer as open_24h,
       count(distinct c.user_id) filter (where not c.is_open and c.created_at > now() - interval '24 hours')::integer as closed_24h,
       count(distinct c.user_id) filter (where not c.is_open and (c.created_at at time zone 'Asia/Kolkata')::date
                                         = (now() at time zone 'Asia/Kolkata')::date)::integer as closed_today
from public.checkins c
where c.created_at > now() - interval '48 hours'
group by c.restaurant_id;
comment on view public.checkin_summary is 'Deliberately runs as owner: aggregate counts only, never a user id, photo or position.';
revoke all on public.checkin_summary from anon, authenticated;
grant select on public.checkin_summary to anon, authenticated;

-- Live suspension (same definition as restaurant_scores.active_suspension) + 2 or more distinct people who
-- checked the outlet in as open within 48 hours, after the suspension date.
create or replace view public.open_while_suspended with (security_barrier = on) as
select cl.restaurant_id, r.slug, r.name, a.name as area, r.is_demo, cl.suspension_id, cl.suspended_on,
       count(distinct c.user_id)::integer as open_reporters_48h,
       max(c.created_at) as last_open_at
from public.restaurant_clearance cl
join public.restaurants r on r.id = cl.restaurant_id
left join public.areas a on a.id = r.area_id
join public.checkins c on c.restaurant_id = cl.restaurant_id and c.is_open
  and c.created_at > now() - interval '48 hours'
  and (c.created_at at time zone 'Asia/Kolkata')::date >= cl.suspended_on
where cl.status = 'active' and cl.cleared_on is null and cl.suspended_on > current_date - 180
group by cl.restaurant_id, r.slug, r.name, a.name, r.is_demo, cl.suspension_id, cl.suspended_on
having count(distinct c.user_id) >= 2;
comment on view public.open_while_suspended is 'Deliberately runs as owner: outlet, suspension date and a count of distinct people only.';
revoke all on public.open_while_suspended from anon, authenticated;
grant select on public.open_while_suspended to anon, authenticated;

-- Queue the alert for moderators/admins the first time it fires for a suspension (unique item_type + item_id).
create or replace function private.flag_open_while_suspended() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.moderation_queue (item_type, item_id, restaurant_id, sla_due_at)
  select 'open_while_suspended'::public.queue_item, o.suspension_id, o.restaurant_id, now() + interval '24 hours'
  from public.open_while_suspended o
  where o.restaurant_id = new.restaurant_id
  on conflict (item_type, item_id) do nothing;
  return null;
end $$;
drop trigger if exists checkins_flag_open_while_suspended on public.checkins;
create trigger checkins_flag_open_while_suspended after insert on public.checkins
  for each row when (new.is_open) execute function private.flag_open_while_suspended();

-- Staff close the queue item once an inspection is arranged or the report is judged unfounded.
create or replace function public.resolve_open_alert(p_suspension uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.has_role('inspector', 'moderator', 'admin') then raise exception 'forbidden' using errcode = '42501'; end if;
  update public.moderation_queue set status = 'resolved', resolved_at = now()
   where item_type = 'open_while_suspended' and item_id = p_suspension and status = 'open';
  if not found then raise exception 'alert not open' using errcode = 'P0002'; end if;
end $$;
revoke all on function public.resolve_open_alert(uuid) from public, anon;
grant execute on function public.resolve_open_alert(uuid) to authenticated;

-- Inspect-next: same ranking as 0004 plus +40 and a flag for "possibly operating while suspended".
-- The return type changes, so the function is dropped and recreated (mirrors src/lib/scoring/risk.ts).
drop function if exists public.inspection_queue(integer);
create function public.inspection_queue(p_limit integer default 50)
returns table (restaurant_id uuid, slug text, name text, area text, score numeric, last_inspection_on date,
               open_signals_30d bigint, sickness_7d bigint, in_outbreak boolean, active_suspension boolean,
               open_while_suspended boolean, risk numeric)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_staff() then raise exception 'forbidden' using errcode = '42501'; end if;
  return query
  with base as (
    select rs.id, rs.slug, rs.name, rs.area, rs.score, rs.last_official_on, rs.active_suspension,
      (select count(*) from public.signals s where s.restaurant_id = rs.id and s.trust_tier <> 'verified'
         and s.status = 'active' and s.observed_on > current_date - 30) as open30,
      (select count(*) from public.citizen_reports c where c.restaurant_id = rs.id and c.is_sickness
         and c.status <> 'rejected' and c.created_at > now() - interval '7 days') as sick7,
      exists (select 1 from public.outbreak_alerts a where a.status = 'open' and rs.id = any (a.restaurant_ids)) as outbreak,
      exists (select 1 from public.open_while_suspended o where o.restaurant_id = rs.id) as open_susp
    from public.restaurant_scores rs)
  select b.id, b.slug, b.name, b.area, b.score, b.last_official_on, b.open30, b.sick7, b.outbreak, b.active_suspension, b.open_susp,
    round((100 - b.score) + least(40, b.open30 * 8) + least(45, b.sick7 * 15) + case when b.outbreak then 50 else 0 end
      + case when b.last_official_on is null then 30 else least(30, (current_date - b.last_official_on) / 12.0) end
      + case when b.active_suspension then 20 else 0 end
      + case when b.open_susp then 40 else 0 end, 1)
  from base b
  order by 12 desc
  limit least(greatest(p_limit, 1), 200);
end $$;
revoke all on function public.inspection_queue(integer) from public, anon;
grant execute on function public.inspection_queue(integer) to authenticated;

-- 0007 gave service_role default privileges on new tables; restate for the new objects explicitly.
grant all on public.checkins to service_role;
grant select on public.checkin_summary, public.open_while_suspended to service_role;
grant execute on function public.record_checkin(uuid, boolean, double precision, double precision, text),
  public.resolve_open_alert(uuid), public.inspection_queue(integer) to service_role;
