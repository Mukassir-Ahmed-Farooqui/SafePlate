-- Workflows: trust tiers, inspections -> verified signals, moderation queue with SLAs, appeals / right of reply,
-- outbreak detection, follower notifications, inspect-next queue. All privileged steps are SECURITY DEFINER
-- functions that check the caller's role themselves and pin search_path.

-- ------------------------------------------------------------------ trust tier (mirrors src/lib/scoring/trust.ts)
create or replace function public.derive_trust_tier(p_signal uuid)
returns public.trust_tier language sql stable security definer set search_path = '' as $$
  select case
    when exists (select 1 from public.signals s where s.id = p_signal and s.inspection_id is not null) then 'verified'
    when exists (select 1 from public.signal_sources ss join public.sources so on so.id = ss.source_id
                 where ss.signal_id = p_signal and so.kind = 'official') then 'verified'
    when (select count(distinct lower(so.publisher)) from public.signal_sources ss join public.sources so on so.id = ss.source_id
          where ss.signal_id = p_signal) >= 2 then 'corroborated'
    when exists (select 1 from public.citizen_reports r where r.signal_id = p_signal and r.status = 'approved' and r.geo_check = 'pass')
      then 'corroborated'
    else 'alleged'
  end::public.trust_tier
$$;

create or replace function private.refresh_trust() returns trigger language plpgsql security definer set search_path = '' as $$
declare sid uuid := coalesce(new.signal_id, old.signal_id);
begin
  update public.signals s set trust_tier = public.derive_trust_tier(sid)
  where s.id = sid and s.authority is null; -- signals carrying a named authority were verified at entry
  return null;
end $$;
create trigger signal_sources_trust after insert or delete on public.signal_sources
  for each row execute function private.refresh_trust();

-- ------------------------------------------------------------------ moderation queue with SLAs
create or replace function private.enqueue() returns trigger language plpgsql security definer set search_path = '' as $$
declare
  kind public.queue_item := tg_argv[0]::public.queue_item;
  sla interval := tg_argv[1]::interval;
  rid uuid := case when tg_table_name = 'takedown_requests' then null else (to_jsonb(new) ->> 'restaurant_id')::uuid end;
begin
  insert into public.moderation_queue (item_type, item_id, restaurant_id, sla_due_at)
  values (kind, new.id, rid, now() + sla) on conflict (item_type, item_id) do nothing;
  return new;
end $$;

create trigger q_reports after insert on public.citizen_reports for each row when (new.status = 'pending')
  execute function private.enqueue('citizen_report', '48 hours');
create trigger q_responses after insert on public.business_responses for each row when (new.status = 'pending')
  execute function private.enqueue('business_response', '24 hours');
create trigger q_corrective after insert on public.corrective_actions for each row when (new.status = 'submitted')
  execute function private.enqueue('corrective_action', '72 hours');
create trigger q_claims after insert on public.claims for each row execute function private.enqueue('claim', '72 hours');
create trigger q_appeals after insert on public.appeals for each row execute function private.enqueue('appeal', '7 days');
create trigger q_takedown after insert on public.takedown_requests for each row execute function private.enqueue('takedown', '72 hours');

create or replace function private.resolve_queue(p_type public.queue_item, p_id uuid) returns void
language sql security definer set search_path = '' as $$
  update public.moderation_queue set status = 'resolved', resolved_at = now()
  where item_type = p_type and item_id = p_id and status = 'open'
$$;

-- ------------------------------------------------------------------ moderator decisions
create or replace function public.moderate_report(p_report uuid, p_approve boolean) returns uuid
language plpgsql security definer set search_path = '' as $$
declare r public.citizen_reports; sid uuid;
begin
  if not private.has_role('moderator', 'admin') then raise exception 'forbidden' using errcode = '42501'; end if;
  select * into r from public.citizen_reports where id = p_report and status = 'pending' for update;
  if not found then raise exception 'report not pending' using errcode = 'P0002'; end if;
  if p_approve then
    insert into public.signals (restaurant_id, category, trust_tier, observed_on, summary, is_demo, created_by)
    values (r.restaurant_id, r.category, case when r.geo_check = 'pass' then 'corroborated' else 'alleged' end::public.trust_tier,
            (r.created_at at time zone 'Asia/Kolkata')::date, 'Citizen report: ' || r.description, r.is_demo, (select auth.uid()))
    returning id into sid;
    update public.citizen_reports set status = 'approved', signal_id = sid where id = p_report;
  else
    update public.citizen_reports set status = 'rejected' where id = p_report;
  end if;
  perform private.resolve_queue('citizen_report', p_report);
  return sid;
end $$;

create or replace function public.moderate_response(p_response uuid, p_publish boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.has_role('moderator', 'admin') then raise exception 'forbidden' using errcode = '42501'; end if;
  update public.business_responses set status = case when p_publish then 'published' else 'rejected' end
  where id = p_response and status = 'pending';
  if not found then raise exception 'response not pending' using errcode = 'P0002'; end if;
  perform private.resolve_queue('business_response', p_response);
end $$;

create or replace function public.moderate_corrective(p_action uuid, p_approve boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.has_role('moderator', 'admin') then raise exception 'forbidden' using errcode = '42501'; end if;
  update public.corrective_actions
     set status = case when p_approve then 'approved' else 'rejected' end::public.corrective_status,
         reviewed_by = (select auth.uid()), reviewed_at = now()
   where id = p_action and status = 'submitted';
  if not found then raise exception 'corrective action not pending' using errcode = 'P0002'; end if;
  perform private.resolve_queue('corrective_action', p_action);
end $$;

-- Claims are NEVER auto-approved on licence number alone: licence numbers are printed at the premises, so
-- knowing one proves nothing. A moderator checks the uploaded licence certificate against FoSCoS first.
create or replace function public.moderate_claim(p_claim uuid, p_approve boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare c public.claims;
begin
  if not private.has_role('moderator', 'admin') then raise exception 'forbidden' using errcode = '42501'; end if;
  select * into c from public.claims where id = p_claim and status = 'pending' for update;
  if not found then raise exception 'claim not pending' using errcode = 'P0002'; end if;
  update public.claims set status = case when p_approve then 'approved' else 'rejected' end::public.review_status,
         reviewed_by = (select auth.uid()), reviewed_at = now() where id = p_claim;
  if p_approve then
    update public.restaurants set owner_id = c.user_id, claimed_at = now(), fssai_licence = c.fssai_licence
     where id = c.restaurant_id and owner_id is null;
    if not found then raise exception 'restaurant already claimed' using errcode = '23505'; end if;
    update public.profiles set role = 'owner' where id = c.user_id and role = 'citizen';
  end if;
  insert into public.notifications (user_id, kind, payload)
  values (c.user_id, 'claim_update', jsonb_build_object('claim_id', c.id, 'approved', p_approve));
  perform private.resolve_queue('claim', p_claim);
end $$;

-- ------------------------------------------------------------------ appeals / right of reply
create or replace function private.appeal_opened() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.signals set status = 'under_appeal' where id = new.signal_id and status = 'active';
  return new;
end $$;
create trigger appeals_open after insert on public.appeals for each row execute function private.appeal_opened();

create or replace function public.resolve_appeal(p_appeal uuid, p_uphold boolean, p_resolution text) returns void
language plpgsql security definer set search_path = '' as $$
declare a public.appeals;
begin
  if not private.has_role('moderator', 'admin') then raise exception 'forbidden' using errcode = '42501'; end if;
  if char_length(coalesce(p_resolution, '')) < 10 then raise exception 'resolution reason required' using errcode = '22023'; end if;
  select * into a from public.appeals where id = p_appeal and status = 'open' for update;
  if not found then raise exception 'appeal not open' using errcode = 'P0002'; end if;
  update public.appeals set status = case when p_uphold then 'upheld' else 'rejected' end::public.appeal_status,
         resolution = p_resolution, resolved_at = now(), first_response_at = coalesce(first_response_at, now())
   where id = p_appeal;
  -- Upheld => the signal is retracted (kept for audit, hidden publicly, removed from the score).
  update public.signals set status = case when p_uphold then 'retracted' else 'active' end::public.signal_status
   where id = a.signal_id and status = 'under_appeal';
  insert into public.notifications (user_id, kind, payload)
  values (a.filed_by, 'appeal_update', jsonb_build_object('appeal_id', a.id, 'upheld', p_uphold));
  perform private.resolve_queue('appeal', p_appeal);
end $$;

-- ------------------------------------------------------------------ inspections => verified signals
create or replace function private.inspection_to_signals() returns trigger language plpgsql security definer set search_path = '' as $$
declare f jsonb;
begin
  if new.hygiene_score_pct is not null then
    insert into public.signals (restaurant_id, category, trust_tier, observed_on, summary, authority, hygiene_score_pct, inspection_id, created_by)
    values (new.restaurant_id, 'inspection_pass', 'verified', new.inspected_on,
            'Field inspection logged: hygiene score ' || new.hygiene_score_pct || '%.', 'SafePlate inspector log',
            new.hygiene_score_pct, new.id, new.inspector_id);
  end if;
  for f in select * from jsonb_array_elements(new.findings) loop
    insert into public.signals (restaurant_id, category, trust_tier, observed_on, summary, authority, inspection_id, created_by)
    values (new.restaurant_id, (f ->> 'category')::public.violation_category, 'verified', new.inspected_on,
            left(coalesce(f ->> 'note', 'Finding recorded during inspection.'), 1000), 'SafePlate inspector log', new.id, new.inspector_id);
  end loop;
  update public.corrective_actions set status = 'verified', reviewed_by = new.inspector_id, reviewed_at = now()
   where id = any (new.verify_corrective_ids) and restaurant_id = new.restaurant_id and status in ('submitted', 'approved');
  return new;
end $$;
create trigger inspections_signals after insert on public.inspections for each row execute function private.inspection_to_signals();

-- ------------------------------------------------------------------ follower notifications
create or replace function private.notify_followers() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.category = 'inspection_pass' or new.is_demo then return new; end if;
  insert into public.notifications (user_id, kind, payload)
  select distinct f.user_id, 'new_signal',
         jsonb_build_object('signal_id', new.id, 'restaurant_id', new.restaurant_id, 'category', new.category, 'tier', new.trust_tier)
  from public.follows f
  join public.restaurants r on r.id = new.restaurant_id
  where f.restaurant_id = new.restaurant_id or f.area_id = r.area_id;
  return new;
end $$;
create trigger signals_notify after insert on public.signals for each row execute function private.notify_followers();

-- ------------------------------------------------------------------ outbreak detection (mirrors src/lib/geo/outbreak.ts)
-- >= 3 sickness reports within 2 km of a seed report inside 48 h, not already part of an open alert.
create or replace function public.detect_outbreaks() returns integer
language plpgsql security definer set search_path = '' as $$
declare seed record; members uuid[]; created integer := 0; alert_id uuid;
begin
  update public.outbreak_alerts set status = 'closed' where status = 'open' and window_end < now() - interval '7 days';
  for seed in
    select r.id, r.location from public.citizen_reports r
    where r.is_sickness and r.status <> 'rejected' and r.created_at > now() - interval '48 hours'
    order by r.created_at
  loop
    continue when exists (select 1 from public.outbreak_alerts a where a.status = 'open' and seed.id = any (a.report_ids));
    select array_agg(r2.id) into members from public.citizen_reports r2
    where r2.is_sickness and r2.status <> 'rejected' and r2.created_at > now() - interval '48 hours'
      and extensions.st_dwithin(r2.location, seed.location, 2000)
      and not exists (select 1 from public.outbreak_alerts a where a.status = 'open' and r2.id = any (a.report_ids));
    if coalesce(array_length(members, 1), 0) >= 3 then
      insert into public.outbreak_alerts (report_ids, restaurant_ids, centroid, window_start, window_end, report_count)
      select members, array_agg(distinct c.restaurant_id),
             extensions.st_centroid(extensions.st_collect(c.location::extensions.geometry))::extensions.geography,
             min(c.created_at), max(c.created_at), count(*)
      from public.citizen_reports c where c.id = any (members)
      returning id into alert_id;
      insert into public.notifications (user_id, kind, payload)
      select p.id, 'outbreak', jsonb_build_object('alert_id', alert_id, 'reports', array_length(members, 1))
      from public.profiles p where p.role in ('inspector', 'admin');
      created := created + 1;
    end if;
  end loop;
  return created;
end $$;
revoke all on function public.detect_outbreaks() from public, anon, authenticated;

create or replace function private.on_sickness_report() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform public.detect_outbreaks();
  return null;
end $$;
create trigger reports_outbreak after insert on public.citizen_reports for each row when (new.is_sickness)
  execute function private.on_sickness_report();

-- ------------------------------------------------------------------ inspect-next queue (mirrors src/lib/scoring/risk.ts)
create or replace function public.inspection_queue(p_limit integer default 50)
returns table (restaurant_id uuid, slug text, name text, area text, score numeric, last_inspection_on date,
               open_signals_30d bigint, sickness_7d bigint, in_outbreak boolean, active_suspension boolean, risk numeric)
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
      exists (select 1 from public.outbreak_alerts a where a.status = 'open' and rs.id = any (a.restaurant_ids)) as outbreak
    from public.restaurant_scores rs)
  select b.id, b.slug, b.name, b.area, b.score, b.last_official_on, b.open30, b.sick7, b.outbreak, b.active_suspension,
    round((100 - b.score) + least(40, b.open30 * 8) + least(45, b.sick7 * 15) + case when b.outbreak then 50 else 0 end
      + case when b.last_official_on is null then 30 else least(30, (current_date - b.last_official_on) / 12.0) end
      + case when b.active_suspension then 20 else 0 end, 1)
  from base b
  order by 11 desc
  limit least(greatest(p_limit, 1), 200);
end $$;
revoke all on function public.inspection_queue(integer) from public, anon;
grant execute on function public.inspection_queue(integer) to authenticated;

-- Decision functions: callable by signed-in users (each checks the role itself), never by anon.
do $$
declare f text;
begin
  foreach f in array array['public.moderate_report(uuid, boolean)', 'public.moderate_response(uuid, boolean)',
    'public.moderate_corrective(uuid, boolean)', 'public.moderate_claim(uuid, boolean)',
    'public.resolve_appeal(uuid, boolean, text)', 'public.derive_trust_tier(uuid)']
  loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;
revoke all on all functions in schema private from public, anon, authenticated;
grant execute on function private.current_app_role(), private.has_role(public.app_role[]), private.is_staff(),
  private.owns_restaurant(uuid) to anon, authenticated;
