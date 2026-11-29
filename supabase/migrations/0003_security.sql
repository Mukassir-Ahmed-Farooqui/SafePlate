-- Least-privilege access model. Read this file top to bottom: every grant has a matching RLS policy.
-- Roles: anon (signed out), authenticated (any signed-in user; app role in profiles.role),
-- service_role (server routes after their own checks + the pipeline; bypasses RLS).

-- ------------------------------------------------------------------ role helpers
create or replace function private.current_app_role()
returns public.app_role language sql stable security definer set search_path = '' as $$
  select coalesce((select p.role from public.profiles p where p.id = (select auth.uid())), 'citizen'::public.app_role)
$$;

create or replace function private.has_role(variadic roles public.app_role[])
returns boolean language sql stable security definer set search_path = '' as $$
  select (select auth.uid()) is not null and private.current_app_role() = any (roles)
$$;

create or replace function private.is_staff() returns boolean language sql stable security definer set search_path = '' as $$
  select private.has_role('inspector', 'moderator', 'admin')
$$;

create or replace function private.owns_restaurant(rid uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.restaurants r where r.id = rid and r.owner_id = (select auth.uid()) and (select auth.uid()) is not null)
$$;

grant usage on schema private to anon, authenticated;
revoke all on all functions in schema private from public;
grant execute on function private.current_app_role(), private.has_role(public.app_role[]), private.is_staff(),
  private.owns_restaurant(uuid) to anon, authenticated;

-- ------------------------------------------------------------------ new user => citizen profile
create or replace function private.handle_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, role) values (new.id, 'citizen') on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function private.handle_new_user();

-- ------------------------------------------------------------------ PROFILES
grant select on public.profiles to authenticated;
grant update (display_name) on public.profiles to authenticated; -- column grant: role can never be self-updated
create policy profiles_select_own on public.profiles for select to authenticated
  using (id = (select auth.uid()) or private.has_role('moderator', 'admin'));
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create or replace function public.admin_set_role(p_user uuid, p_role public.app_role)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.has_role('admin') then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_user = (select auth.uid()) then raise exception 'admins cannot change their own role' using errcode = '42501'; end if;
  update public.profiles set role = p_role where id = p_user;
end $$;
revoke all on function public.admin_set_role(uuid, public.app_role) from public, anon;
grant execute on function public.admin_set_role(uuid, public.app_role) to authenticated;

-- ------------------------------------------------------------------ PUBLIC REFERENCE DATA
grant select on public.areas, public.sources, public.restaurants, public.signals, public.signal_sources,
  public.outbreak_alerts to anon, authenticated;
grant select on public.restaurant_scores to anon, authenticated;

create policy areas_read on public.areas for select to anon, authenticated using (true);
create policy sources_read on public.sources for select to anon, authenticated using (true);
create policy restaurants_read on public.restaurants for select to anon, authenticated using (true);
create policy signals_read on public.signals for select to anon, authenticated
  using (status <> 'retracted' or private.is_staff());
create policy signal_sources_read on public.signal_sources for select to anon, authenticated using (true);
create policy outbreaks_read on public.outbreak_alerts for select to anon, authenticated using (true);

-- Staff writes (inspector / moderator / admin). Owners never write signals.
grant insert, update on public.signals, public.sources, public.signal_sources to authenticated;
create policy signals_staff_insert on public.signals for insert to authenticated with check (private.is_staff() and created_by = (select auth.uid()));
create policy signals_staff_update on public.signals for update to authenticated using (private.has_role('moderator', 'admin'));
create policy sources_staff_insert on public.sources for insert to authenticated with check (private.is_staff());
create policy sources_staff_update on public.sources for update to authenticated using (private.has_role('moderator', 'admin'));
create policy signal_sources_staff_insert on public.signal_sources for insert to authenticated with check (private.is_staff());

-- Restaurants: staff may create/edit; an owner may only edit description/phone/website (enforced by trigger).
grant insert, update on public.restaurants to authenticated;
create policy restaurants_staff_insert on public.restaurants for insert to authenticated with check (private.is_staff());
create policy restaurants_update on public.restaurants for update to authenticated
  using (private.is_staff() or owner_id = (select auth.uid()))
  with check (private.is_staff() or owner_id = (select auth.uid()));

create or replace function private.guard_restaurant_update() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.updated_at := now();
  if (select auth.role()) = 'service_role' or private.is_staff() then return new; end if;
  if (new.id, new.slug, new.name, new.area_id, new.address, new.cuisine, new.location, new.location_precision,
      new.fssai_licence, new.is_caterer, new.is_demo, new.owner_id, new.claimed_at, new.created_at)
     is distinct from
     (old.id, old.slug, old.name, old.area_id, old.address, old.cuisine, old.location, old.location_precision,
      old.fssai_licence, old.is_caterer, old.is_demo, old.owner_id, old.claimed_at, old.created_at) then
    raise exception 'owners may only update description, phone and website' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger restaurants_guard before update on public.restaurants for each row execute function private.guard_restaurant_update();

-- ------------------------------------------------------------------ CITIZEN REPORTS
-- No direct INSERT for clients: /api/reports validates session, Turnstile, upload, EXIF & dedupe, then inserts
-- with the service role. Clients may read their own reports; staff read all. The public sees only the
-- safe projection in public.public_reports (no reporter id, IP hash, raw photo path or hashes).
grant select on public.citizen_reports to authenticated;
create policy reports_select on public.citizen_reports for select to authenticated
  using (reporter_id = (select auth.uid()) or private.has_role('moderator', 'admin', 'inspector'));

create or replace view public.public_reports with (security_barrier = on) as
  select id, restaurant_id, category, description, is_sickness, reporter_display, public_photo_path,
         geo_check, created_at, is_demo,
         round(extensions.st_y(location::extensions.geometry)::numeric, 3) as lat, -- ~100 m precision for privacy
         round(extensions.st_x(location::extensions.geometry)::numeric, 3) as lng
  from public.citizen_reports where status = 'approved';
comment on view public.public_reports is 'Deliberately runs as owner: exposes only approved reports and only non-identifying columns.';
grant select on public.public_reports to anon, authenticated;

-- ------------------------------------------------------------------ OWNER WORKFLOWS
grant select, insert on public.claims to authenticated;
create policy claims_insert on public.claims for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'pending' and reviewed_by is null);
create policy claims_select on public.claims for select to authenticated
  using (user_id = (select auth.uid()) or private.has_role('moderator', 'admin'));

grant select on public.business_responses to anon, authenticated;
grant insert on public.business_responses to authenticated;
create policy responses_read on public.business_responses for select to anon, authenticated
  using (status = 'published' or author_id = (select auth.uid()) or private.has_role('moderator', 'admin'));
create policy responses_insert on public.business_responses for insert to authenticated
  with check (author_id = (select auth.uid()) and status = 'pending' and private.owns_restaurant(restaurant_id)
              and exists (select 1 from public.signals s where s.id = signal_id and s.restaurant_id = business_responses.restaurant_id));

grant select on public.corrective_actions to anon, authenticated;
grant insert on public.corrective_actions to authenticated;
create policy corrective_read on public.corrective_actions for select to anon, authenticated
  using (status <> 'rejected' or author_id = (select auth.uid()) or private.has_role('moderator', 'admin'));
create policy corrective_insert on public.corrective_actions for insert to authenticated
  with check (author_id = (select auth.uid()) and status = 'submitted' and reviewed_by is null and source_url is null
              and private.owns_restaurant(restaurant_id)
              and exists (select 1 from public.signals s where s.id = signal_id and s.restaurant_id = corrective_actions.restaurant_id));

grant select, insert on public.appeals to authenticated;
create policy appeals_insert on public.appeals for insert to authenticated
  with check (filed_by = (select auth.uid()) and status = 'open' and private.owns_restaurant(restaurant_id)
              and exists (select 1 from public.signals s where s.id = signal_id and s.restaurant_id = appeals.restaurant_id));
create policy appeals_select on public.appeals for select to authenticated
  using (filed_by = (select auth.uid()) or private.has_role('moderator', 'admin'));

-- ------------------------------------------------------------------ INSPECTORS
grant select, insert on public.inspections to authenticated;
create policy inspections_insert on public.inspections for insert to authenticated
  with check (private.has_role('inspector', 'admin') and inspector_id = (select auth.uid()));
create policy inspections_select on public.inspections for select to authenticated using (private.is_staff());

-- ------------------------------------------------------------------ MODERATION / OPS (staff only)
grant select, update (status, assigned_to, resolved_at) on public.moderation_queue to authenticated;
create policy queue_staff on public.moderation_queue for select to authenticated using (private.has_role('moderator', 'admin'));
create policy queue_staff_update on public.moderation_queue for update to authenticated using (private.has_role('moderator', 'admin'));

grant select on public.takedown_requests to authenticated;
create policy takedown_staff on public.takedown_requests for select to authenticated using (private.has_role('moderator', 'admin'));

grant select on public.pipeline_runs to authenticated;
create policy pipeline_staff on public.pipeline_runs for select to authenticated using (private.is_staff());

-- ------------------------------------------------------------------ PERSONAL
grant select, insert, delete on public.follows to authenticated;
create policy follows_own on public.follows for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

grant select on public.notifications to authenticated;
create policy notifications_own on public.notifications for select to authenticated using (user_id = (select auth.uid()));

grant select (user_id, chat_id, linked_at) on public.telegram_links to authenticated;
create policy telegram_own on public.telegram_links for select to authenticated using (user_id = (select auth.uid()));

-- ------------------------------------------------------------------ AUDIT LOG (append-only)
grant select on public.audit_log to authenticated;
create policy audit_admin_read on public.audit_log for select to authenticated using (private.has_role('admin'));
revoke insert, update, delete, truncate on public.audit_log from anon, authenticated, service_role;

create or replace function private.audit_log_immutable() returns trigger language plpgsql set search_path = '' as $$
begin
  raise exception 'audit_log is append-only' using errcode = '42501';
end $$;
create trigger audit_log_no_update before update or delete on public.audit_log
  for each row execute function private.audit_log_immutable();
create trigger audit_log_no_truncate before truncate on public.audit_log
  for each statement execute function private.audit_log_immutable();

create or replace function private.audit() returns trigger language plpgsql security definer set search_path = '' as $$
declare
  redact text[] := array['ip_hash', 'photo_path', 'photo_sha256', 'photo_dhash', 'location', 'link_code_hash', 'requester_email'];
  o jsonb := case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) - redact end;
  n jsonb := case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) - redact end;
begin
  insert into public.audit_log (actor_id, action, entity, entity_id, old_data, new_data)
  values ((select auth.uid()), lower(tg_op), tg_table_name, coalesce(n ->> 'id', o ->> 'id'), o, n);
  return coalesce(new, old);
end $$;

do $$
declare t text;
begin
  foreach t in array array['profiles','restaurants','signals','citizen_reports','claims','business_responses',
    'corrective_actions','appeals','inspections','moderation_queue','takedown_requests']
  loop
    execute format('create trigger %I after insert or update or delete on public.%I for each row execute function private.audit()',
                   'audit_' || t, t);
  end loop;
end $$;

-- Functions in public default to EXECUTE for PUBLIC; tighten the scoring ones to read-only roles explicitly.
grant execute on function public.score_breakdown(uuid, timestamptz), public.safeplate_score(uuid, timestamptz)
  to anon, authenticated;
