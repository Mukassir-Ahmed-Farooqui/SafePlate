-- RLS / privilege tests. Run with: supabase test db   (requires `supabase start`; pgTAP ships with the local stack)
begin;
create extension if not exists pgtap with schema extensions;
select plan(32);

-- ---------------------------------------------------------------- fixtures (as postgres)
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000c1', 'citizen@test.local'),
  ('00000000-0000-0000-0000-0000000000c2', 'other@test.local'),
  ('00000000-0000-0000-0000-0000000000a1', 'owner@test.local'),
  ('00000000-0000-0000-0000-0000000000b1', 'inspector@test.local'),
  ('00000000-0000-0000-0000-0000000000d1', 'mod@test.local'),
  ('00000000-0000-0000-0000-0000000000e1', 'admin@test.local');
update public.profiles set role = 'owner' where id = '00000000-0000-0000-0000-0000000000a1';
update public.profiles set role = 'inspector' where id = '00000000-0000-0000-0000-0000000000b1';
update public.profiles set role = 'moderator' where id = '00000000-0000-0000-0000-0000000000d1';
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-0000000000e1';

insert into public.areas (id, slug, name, centroid) values
  ('10000000-0000-0000-0000-000000000001', 'test-area', 'Test Area', extensions.st_makepoint(78.4, 17.4)::extensions.geography);
insert into public.restaurants (id, slug, name, area_id, location, owner_id) values
  ('20000000-0000-0000-0000-000000000001', 'owned-place', 'Owned Place', '10000000-0000-0000-0000-000000000001',
   extensions.st_makepoint(78.4, 17.4)::extensions.geography, '00000000-0000-0000-0000-0000000000a1'),
  ('20000000-0000-0000-0000-000000000002', 'other-place', 'Other Place', '10000000-0000-0000-0000-000000000001',
   extensions.st_makepoint(78.41, 17.41)::extensions.geography, null);
insert into public.signals (id, restaurant_id, category, trust_tier, observed_on, summary, authority) values
  ('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'pests', 'verified', current_date, 'Cockroaches seen in kitchen', 'Test authority'),
  ('30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000002', 'expired', 'alleged', current_date, 'Expired milk alleged', null),
  ('30000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000002', 'pests', 'verified', current_date, 'Retracted signal here', 'Test'),
  ('30000000-0000-0000-0000-000000000004', '20000000-0000-0000-0000-000000000001', 'expired', 'verified', current_date - 90, 'Expired stock found', 'Test');
update public.signals set status = 'retracted' where id = '30000000-0000-0000-0000-000000000003';
insert into public.citizen_reports (id, restaurant_id, reporter_id, category, description, location, status, ip_hash) values
  ('40000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-0000000000c1',
   'pests', 'Saw a rat near the counter', extensions.st_makepoint(78.41, 17.41)::extensions.geography, 'approved', 'secret-hash');

-- ---------------------------------------------------------------- score function
select is(public.safeplate_score('20000000-0000-0000-0000-000000000001'), round(100 - 10 - 7 * exp(-1.0), 1),
  'score = 100 - 10*1*e^0 - 7*1*e^(-90/90)');

-- ---------------------------------------------------------------- anon
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select ok((select count(*) from public.restaurants where slug in ('owned-place','other-place')) = 2, 'anon reads restaurants');
select ok((select count(*) from public.signals where id::text like '30000000-%') = 3, 'anon reads signals but not retracted ones');
select throws_ok($$ select * from public.citizen_reports $$, '42501', null, 'anon cannot read raw citizen reports');
select ok((select count(*) from public.public_reports where id = '40000000-0000-0000-0000-000000000001') = 1, 'anon reads the safe public_reports projection');
select throws_ok($$ select ip_hash from public.public_reports $$, '42703', null, 'public projection has no ip_hash');
select throws_ok($$ insert into public.signals (restaurant_id, category, observed_on, summary)
  values ('20000000-0000-0000-0000-000000000002', 'pests', current_date, 'anon tries to add') $$, '42501', null, 'anon cannot insert signals');
select throws_ok($$ select * from public.audit_log $$, '42501', null, 'anon cannot read audit log');
select throws_ok($$ select public.detect_outbreaks() $$, '42501', null, 'anon cannot run outbreak detection');
select throws_ok($$ select * from public.pipeline_seen $$, '42501', null, 'anon cannot read pipeline bookkeeping');
reset role;

-- ---------------------------------------------------------------- citizen
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', true);
select throws_ok($$ update public.profiles set role = 'admin' where id = auth.uid() $$, '42501', null, 'citizen cannot self-promote (column grant)');
select lives_ok($$ update public.profiles set display_name = 'Ravi' where id = auth.uid() $$, 'citizen can set display name');
select throws_ok($$ insert into public.citizen_reports (restaurant_id, reporter_id, category, description, location)
  values ('20000000-0000-0000-0000-000000000002', auth.uid(), 'pests', 'direct insert bypassing API', extensions.st_makepoint(78.41, 17.41)::extensions.geography) $$,
  '42501', null, 'citizen cannot insert reports directly (must go through API checks)');
select ok((select count(*) from public.citizen_reports) = 1, 'citizen sees own report');
select throws_ok($$ insert into public.signals (restaurant_id, category, observed_on, summary, created_by)
  values ('20000000-0000-0000-0000-000000000002', 'pests', current_date, 'citizen tries', auth.uid()) $$, '42501', null, 'citizen cannot insert signals');
select is((select count(*)::int from public.moderation_queue), 0, 'citizen sees no moderation queue rows');
select throws_ok($$ select public.moderate_report('40000000-0000-0000-0000-000000000001', true) $$, '42501', null, 'citizen cannot moderate');
select throws_ok($$ select public.admin_set_role(auth.uid(), 'admin') $$, '42501', null, 'citizen cannot call admin_set_role');
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', true);
select is((select count(*)::int from public.citizen_reports), 0, 'another citizen cannot read someone else''s report');
reset role;

-- ---------------------------------------------------------------- owner
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select lives_ok($$ insert into public.business_responses (signal_id, restaurant_id, author_id, body)
  values ('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', auth.uid(), 'We fixed this the same day.') $$,
  'owner can respond to a signal on their own restaurant');
select throws_ok($$ insert into public.business_responses (signal_id, restaurant_id, author_id, body)
  values ('30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000002', auth.uid(), 'Not my restaurant but...') $$,
  '42501', null, 'owner cannot respond on a restaurant they do not own');
select throws_ok($$ insert into public.business_responses (signal_id, restaurant_id, author_id, body, status)
  values ('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', auth.uid(), 'Self-published reply', 'published') $$,
  '42501', null, 'owner cannot self-publish a response');
select lives_ok($$ update public.restaurants set description = 'Family kitchen since 1990' where id = '20000000-0000-0000-0000-000000000001' $$,
  'owner can edit description');
select throws_ok($$ update public.restaurants set name = 'Renamed' where id = '20000000-0000-0000-0000-000000000001' $$,
  '42501', null, 'owner cannot rename / move restaurant');
select throws_ok($$ insert into public.corrective_actions (signal_id, restaurant_id, author_id, description, status)
  values ('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', auth.uid(), 'Pest control done', 'verified') $$,
  '42501', null, 'owner cannot mark own corrective action verified');
reset role;

-- ---------------------------------------------------------------- inspector
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', true);
select lives_ok($$ insert into public.inspections (restaurant_id, inspector_id, hygiene_score_pct, findings)
  values ('20000000-0000-0000-0000-000000000002', auth.uid(), 74, '[{"category":"records","note":"No pest control log"}]') $$,
  'inspector logs an inspection');
select is((select count(*)::int from public.signals where restaurant_id = '20000000-0000-0000-0000-000000000002'
  and trust_tier = 'verified' and authority = 'SafePlate inspector log'), 2, 'inspection produced verified signals');
reset role;

-- ---------------------------------------------------------------- news pipeline: tiers are derived by the DB (as the service role writes them)
insert into public.signals (id, restaurant_id, category, trust_tier, observed_on, summary) values
  ('30000000-0000-0000-0000-000000000009', '20000000-0000-0000-0000-000000000002', 'rotten', 'alleged', current_date, 'Reported by Paper A: spoiled meat found');
insert into public.sources (id, kind, publisher, url) values
  ('50000000-0000-0000-0000-000000000001', 'news', 'Paper A', 'https://a.example/raid'),
  ('50000000-0000-0000-0000-000000000002', 'news', 'Paper B', 'https://b.example/raid'),
  ('50000000-0000-0000-0000-000000000003', 'official', 'Commissioner of Food Safety, Telangana', 'https://foodsafety.telangana.gov.in/p/1');
insert into public.signal_sources (signal_id, source_id) values ('30000000-0000-0000-0000-000000000009', '50000000-0000-0000-0000-000000000001');
select is((select trust_tier::text from public.signals where id = '30000000-0000-0000-0000-000000000009'), 'alleged', 'one news publisher stays alleged');
insert into public.signal_sources (signal_id, source_id) values ('30000000-0000-0000-0000-000000000009', '50000000-0000-0000-0000-000000000002');
select is((select trust_tier::text from public.signals where id = '30000000-0000-0000-0000-000000000009'), 'corroborated', 'a second independent publisher corroborates');
insert into public.signal_sources (signal_id, source_id) values ('30000000-0000-0000-0000-000000000009', '50000000-0000-0000-0000-000000000003');
select is((select trust_tier::text from public.signals where id = '30000000-0000-0000-0000-000000000009'), 'verified', 'an official source verifies');

-- ---------------------------------------------------------------- audit log is append-only, even for postgres
select throws_ok($$ delete from public.audit_log $$, '42501', null, 'audit log rows cannot be deleted');
select throws_ok($$ update public.audit_log set action = 'x' $$, '42501', null, 'audit log rows cannot be updated');

select * from finish();
rollback;
