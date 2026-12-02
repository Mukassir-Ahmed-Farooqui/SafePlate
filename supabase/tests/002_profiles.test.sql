-- Profile row privacy and the account-settings column grants (0009). Run with: supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(11);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000f1', 'me@test.local'),
  ('00000000-0000-0000-0000-0000000000f2', 'you@test.local');
insert into public.areas (id, slug, name, centroid) values
  ('10000000-0000-0000-0000-0000000000f1', 'profile-test-area', 'Profile Test Area', extensions.st_makepoint(78.4, 17.4)::extensions.geography);

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000f1","role":"authenticated"}', true);

select is((select count(*) from public.profiles)::int, 1, 'a citizen sees exactly one profile row: their own');
select is((select count(*) from public.profiles where id = '00000000-0000-0000-0000-0000000000f2')::int, 0, 'another user''s profile is invisible');
select lives_ok($$ update public.profiles set display_name = 'Me', home_area_id = '10000000-0000-0000-0000-0000000000f1', preferred_locale = 'te'
  where id = auth.uid() $$, 'own display name, home area and language are editable');
select is((select preferred_locale from public.profiles where id = auth.uid()), 'te', 'preferred language saved');
select throws_ok($$ update public.profiles set preferred_locale = 'fr' where id = auth.uid() $$, '23514', null, 'only supported languages');
select throws_ok($$ update public.profiles set role = 'admin' where id = auth.uid() $$, '42501', null, 'role is not self-editable');
select throws_ok($$ update public.profiles set deleted_at = now() where id = auth.uid() $$, '42501', null, 'deleted_at is not self-editable');
update public.profiles set display_name = 'Hijacked' where id = '00000000-0000-0000-0000-0000000000f2';
reset role;
select is((select display_name from public.profiles where id = '00000000-0000-0000-0000-0000000000f2'), null, 'updating someone else''s row changes nothing');

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok($$ select * from public.profiles $$, '42501', null, 'anon cannot read profiles');
select throws_ok($$ update public.profiles set display_name = 'x' $$, '42501', null, 'anon cannot update profiles');
reset role;

select is((select home_area_id from public.profiles where id = '00000000-0000-0000-0000-0000000000f1'), '10000000-0000-0000-0000-0000000000f1'::uuid, 'home area stored');

select * from finish();
rollback;
