-- Behaviour test for migration 0012, safe to run against the live database: everything happens inside one
-- transaction that is rolled back. It uses a fictional [Demo] outlet and throwaway users created in the same
-- transaction, so no check-in, user or suspension is ever left behind.
--   psql "$DB" -f supabase/tests/002_checkins.live.sql   (or POST it to the Management API query endpoint)
-- The results come back as the text of a deliberate final error, which also guarantees the rollback.
begin;

create temp table results (n serial, name text, ok boolean, detail text) on commit drop;
grant all on results to authenticated, anon;
grant usage on sequence results_n_seq to authenticated, anon;

-- Fixtures: a [Demo] outlet with a fresh suspension, three confirmed users and one unconfirmed user.
create temp table fx on commit drop as
select r.id as rid, extensions.st_y(r.location::extensions.geometry) as lat, extensions.st_x(r.location::extensions.geometry) as lng,
       r.location_precision as prec, gen_random_uuid() as u1, gen_random_uuid() as u2, gen_random_uuid() as u3, gen_random_uuid() as u4
from public.restaurants r where r.is_demo order by r.slug limit 1;
grant select on fx to authenticated, anon;

insert into auth.users (id, instance_id, aud, role, email, email_confirmed_at, created_at, updated_at)
select u, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', u::text || '@test.invalid',
       case when u = fx.u4 then null else now() end, now(), now()
from fx, unnest(array[fx.u1, fx.u2, fx.u3, fx.u4]) u;

insert into public.signals (restaurant_id, category, trust_tier, observed_on, summary, is_demo)
select rid, 'licence_suspended', 'verified', (now() at time zone 'Asia/Kolkata')::date, 'Test suspension (rolled back).', true from fx;

create or replace function pg_temp.as_user(u uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true),
         set_config('role', 'authenticated', true);
$$;
create or replace function pg_temp.expect_error(sql text, code text) returns text language plpgsql as $$
begin
  execute sql;
  return 'no error';
exception when others then
  return case when sqlstate = code then 'ok' else sqlstate || ' ' || sqlerrm end;
end $$;

-- 1. score and trust tier before
create temp table before on commit drop as
select public.safeplate_score(rid) as score, (select count(*) from public.signals s where s.restaurant_id = fx.rid) as signals from fx;
grant select on before to authenticated;

-- 2. as user 1: a valid open check-in at the pin
select pg_temp.as_user(u1) from fx;
insert into results (name, ok, detail)
select 'confirmed user checks in at the pin', public.record_checkin(rid, true, lat, lng) is not null, null from fx;
insert into results (name, ok, detail)
select 'second check-in within 6 h is refused (SP429)', d = 'ok', d
from (select pg_temp.expect_error(format('select public.record_checkin(%L, false, %s, %s)', rid, lat, lng), 'SP429') d from fx) x;
insert into results (name, ok, detail)
select 'far away (~1.1 km) is refused (SP422)', d = 'ok', d
from (select pg_temp.expect_error(format('select public.record_checkin(%L, true, %s, %s)', rid, lat + 0.01, lng), 'SP422') d from fx) x;
insert into results (name, ok, detail)
select 'someone else''s upload path is refused', d = 'ok', d
from (select pg_temp.expect_error(format('select public.record_checkin(%L, true, %s, %s, %L)', rid, lat, lng,
       'checkin/' || u2 || '/' || gen_random_uuid() || '.jpg'), '42501') d from fx) x;
insert into results (name, ok, detail)
select 'clients cannot read the raw table', d = 'ok', d
from (select pg_temp.expect_error('select * from public.checkins', '42501') d) x;
insert into results (name, ok, detail)
select 'one opener is not an alert yet', not exists (select 1 from public.open_while_suspended o, fx where o.restaurant_id = fx.rid), null;
reset role;

-- 3. unconfirmed email is refused
select pg_temp.as_user(u4) from fx;
insert into results (name, ok, detail)
select 'unconfirmed email is refused', d = 'ok', d
from (select pg_temp.expect_error(format('select public.record_checkin(%L, true, %s, %s)', rid, lat, lng), '42501') d from fx) x;
reset role;

-- 4. signed out (anon) cannot call it at all
set local role anon;
insert into results (name, ok, detail)
select 'anon cannot execute record_checkin', d = 'ok', d
from (select pg_temp.expect_error(format('select public.record_checkin(%L, true, %s, %s)', rid, lat, lng), '42501') d from fx) x;
reset role;

-- 5. second distinct opener => alert + queue item; a third closed report does not count as open
select pg_temp.as_user(u2) from fx;
select public.record_checkin(rid, true, lat + 0.0005, lng) from fx; -- ~55 m away
reset role;
select pg_temp.as_user(u3) from fx;
select public.record_checkin(rid, false, lat, lng) from fx;
insert into results (name, ok, detail)
select 'public summary counts distinct people, no ids', s.open_24h = 2 and s.closed_today = 1 and s.closed_24h = 1,
       row_to_json(s)::text
from public.checkin_summary s, fx where s.restaurant_id = fx.rid;
insert into results (name, ok, detail)
select 'two openers within 48 h raise the alert', o.open_reporters_48h = 2, row_to_json(o)::text
from public.open_while_suspended o, fx where o.restaurant_id = fx.rid;
reset role;
insert into results (name, ok, detail)
select 'alert is queued once for moderators', count(*) = 1, count(*)::text
from public.moderation_queue q, fx where q.item_type = 'open_while_suspended' and q.restaurant_id = fx.rid and q.status = 'open';

-- 6. check-ins never change the score, the signals or the trust tiers
insert into results (name, ok, detail)
select 'score and signals unchanged', public.safeplate_score(fx.rid) = b.score
       and (select count(*) from public.signals s where s.restaurant_id = fx.rid) = b.signals,
       public.safeplate_score(fx.rid)::text || ' vs ' || b.score::text
from fx, before b;

-- 7. a citizen cannot close the alert; nobody may read the queue row without a staff role
select pg_temp.as_user(u1) from fx;
insert into results (name, ok, detail)
select 'citizen cannot resolve the alert', d = 'ok', d
from (select pg_temp.expect_error(format('select public.resolve_open_alert(%L)', (select id from public.signals s where s.restaurant_id = fx.rid and s.category = 'licence_suspended' order by created_at desc limit 1)), '42501') d from fx) x;
reset role;

-- Report by raising: the error aborts the transaction, so nothing above can ever be committed.
do $$ begin raise exception 'RESULTS %', (select json_agg(json_build_object('ok', ok, 'test', name, 'detail', detail) order by n) from results); end $$;
rollback;
