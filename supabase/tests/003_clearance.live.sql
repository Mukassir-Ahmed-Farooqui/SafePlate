-- Behaviour test for migration 0014 (who may clear a suspension). Runs in one transaction on a [Demo] outlet and
-- reports through a deliberate final error, so nothing is ever committed. See 002_checkins.live.sql.
begin;
create temp table results (n serial, name text, ok boolean, detail text) on commit drop;
create temp table fx on commit drop as select id as rid from public.restaurants where is_demo order by slug limit 1;

create or replace function pg_temp.sig(cat public.violation_category, tier public.trust_tier, d date, authority text default null) returns uuid
language sql as $$
  insert into public.signals (restaurant_id, category, trust_tier, observed_on, summary, authority, is_demo)
  select rid, cat, tier, d, 'Clearance test (rolled back).', authority, true from fx returning id
$$;
create or replace function pg_temp.state() returns json language sql as $$
  select row_to_json(x) from (select rs.active_suspension, rs.cleared_on, c.reopen_reported_on
    from public.restaurant_scores rs, fx
    left join lateral (select reopen_reported_on from public.restaurant_clearance c where c.restaurant_id = fx.rid order by suspended_on desc limit 1) c on true
    where rs.id = fx.rid) x
$$;

select pg_temp.sig('licence_suspended', 'verified', current_date - 5, 'Test authority');
insert into results (name, ok, detail) select 'verified suspension is active', (pg_temp.state() ->> 'active_suspension')::boolean, pg_temp.state()::text;

select pg_temp.sig('reopened', 'alleged', current_date - 2);
insert into results (name, ok, detail) select 'reported reopening does NOT clear it, but is reported',
  (pg_temp.state() ->> 'active_suspension')::boolean and pg_temp.state() ->> 'reopen_reported_on' = (current_date - 2)::text, pg_temp.state()::text;

select pg_temp.sig('cleared', 'alleged', current_date - 1);
insert into results (name, ok, detail) select 'one news report of a lift cannot clear an official suspension',
  (pg_temp.state() ->> 'active_suspension')::boolean, pg_temp.state()::text;

select pg_temp.sig('cleared', 'verified', current_date, 'Test authority');
insert into results (name, ok, detail) select 'an official lift clears it on that date',
  not (pg_temp.state() ->> 'active_suspension')::boolean and pg_temp.state() ->> 'cleared_on' = current_date::text, pg_temp.state()::text;

insert into results (name, ok, detail) select 'cleared and reopened carry no deduction',
  public.category_severity('cleared') = 0 and public.category_severity('reopened') = 0, null;

do $$ begin raise exception 'RESULTS %', (select json_agg(json_build_object('ok', ok, 'test', name, 'detail', detail) order by n) from results); end $$;
rollback;
