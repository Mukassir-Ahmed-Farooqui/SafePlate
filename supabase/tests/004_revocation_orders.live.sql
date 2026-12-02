-- Behaviour test for migration 0015 (owner uploads a suspension-revocation order; inspector/admin approval clears
-- the outlet). One transaction on a [Demo] outlet with throwaway users; results come back as a deliberate final
-- error, so nothing is ever committed. See 002_checkins.live.sql.
begin;
create temp table results (n serial, name text, ok boolean, detail text) on commit drop;
grant all on results to authenticated; grant usage on sequence results_n_seq to authenticated;
create temp table fx on commit drop as
select r.id as rid, gen_random_uuid() as owner_id, gen_random_uuid() as mod_id, gen_random_uuid() as insp_id,
       null::uuid as susp, null::uuid as other, null::uuid as fix
from public.restaurants r where r.is_demo and r.owner_id is null order by r.slug limit 1;
grant select on fx to authenticated;

insert into auth.users (id, instance_id, aud, role, email, email_confirmed_at, created_at, updated_at)
select u, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', u::text || '@test.invalid', now(), now(), now()
from fx, unnest(array[fx.owner_id, fx.mod_id, fx.insp_id]) u;
update public.profiles p set role = 'owner' from fx where p.id = fx.owner_id;
update public.profiles p set role = 'moderator' from fx where p.id = fx.mod_id;
update public.profiles p set role = 'inspector' from fx where p.id = fx.insp_id;
select set_config('request.jwt.claims', '{"role":"service_role"}', true); -- the claim step a moderator would do
update public.restaurants r set owner_id = fx.owner_id, claimed_at = now() from fx where r.id = fx.rid;
with x as (insert into public.signals (restaurant_id, category, trust_tier, observed_on, summary, authority, is_demo)
  select rid, 'licence_suspended', 'verified', current_date - 20, 'Revocation test suspension (rolled back).', 'Test authority', true from fx returning id)
update fx set susp = (select id from x);
with x as (insert into public.signals (restaurant_id, category, trust_tier, observed_on, summary, is_demo)
  select rid, 'pests', 'alleged', current_date - 20, 'Revocation test finding (rolled back).', true from fx returning id)
update fx set other = (select id from x);

create or replace function pg_temp.as_user(u uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true), set_config('role', 'authenticated', true);
$$;
create or replace function pg_temp.expect_error(sql text, code text) returns text language plpgsql as $$
begin execute sql; return 'no error';
exception when others then return case when sqlstate = code then 'ok' else sqlstate || ' ' || sqlerrm end; end $$;
create or replace function pg_temp.active() returns boolean language sql as $$ select active_suspension from public.restaurant_scores, fx where id = fx.rid $$;

insert into results (name, ok) select 'suspension is active before the order', pg_temp.active();

-- Owner files the order (RLS insert policy as the owner)
select pg_temp.as_user(owner_id) from fx;
insert into public.corrective_actions (signal_id, restaurant_id, author_id, description, proof_path, kind)
select susp, rid, owner_id, 'Revocation order No. TEST/1 issued by the Designated Officer.', 'corrective/' || owner_id || '/' || gen_random_uuid() || '.pdf', 'revocation_order' from fx;
insert into results (name, ok, detail)
select 'an order on a non-suspension signal is refused', d = 'ok', d from (select pg_temp.expect_error(format(
  'insert into public.corrective_actions (signal_id, restaurant_id, author_id, description, kind) values (%L, %L, %L, %L, %L)',
  other, rid, owner_id, 'Not a suspension, should fail.', 'revocation_order'), '23514') d from fx) x;
reset role;
update fx set fix = (select id from public.corrective_actions c where c.signal_id = fx.susp);
insert into results (name, ok, detail) select 'the order is queued for review', exists (select 1 from public.moderation_queue q, fx where q.item_id = fx.fix and q.status = 'open'), null;
insert into results (name, ok) select 'still suspended while the order is pending', pg_temp.active();

select pg_temp.as_user(mod_id) from fx;
insert into results (name, ok, detail) select 'a moderator cannot decide it', d = 'ok', d
from (select pg_temp.expect_error(format('select public.moderate_corrective(%L, true)', fix), '42501') d from fx) x;
insert into results (name, ok, detail) select 'nor through decide_revocation_order', d = 'ok', d
from (select pg_temp.expect_error(format('select public.decide_revocation_order(%L, true, %L)', fix, 'https://example.gov.in/order.pdf'), '42501') d from fx) x;
reset role;

select pg_temp.as_user(insp_id) from fx;
insert into results (name, ok, detail) select 'approval without the official source is refused', d = 'ok', d
from (select pg_temp.expect_error(format('select public.decide_revocation_order(%L, true, null)', fix), '22023') d from fx) x;
select public.decide_revocation_order(fix, true, 'https://foscos.fssai.gov.in/test-order') from fx;
reset role;

insert into results (name, ok, detail)
select 'inspector approval clears the outlet with the source recorded', not pg_temp.active() and c.source_url = 'https://foscos.fssai.gov.in/test-order' and c.status = 'verified',
       (select row_to_json(x)::text from (select cleared_on from public.restaurant_scores where id = fx.rid) x)
from fx join public.corrective_actions c on c.id = fx.fix;
insert into results (name, ok) select 'queue item resolved', not exists (select 1 from public.moderation_queue q, fx where q.item_id = fx.fix and q.status = 'open');

do $$ begin raise exception 'RESULTS %', (select json_agg(json_build_object('ok', ok, 'test', name, 'detail', detail) order by n) from results); end $$;
rollback;
