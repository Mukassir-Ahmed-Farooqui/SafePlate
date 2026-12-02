-- Owner reopen proof. The owner of a claimed outlet uploads the authority's suspension-revocation order as a
-- corrective action of kind 'revocation_order' on the suspension signal. It enters the moderation queue like any
-- fix proof, but only an inspector or admin can decide it, and approving it requires the official source (https)
-- to be recorded. Approval marks it 'verified', which clears the suspension through restaurant_clearance (0011,
-- 0014): the profile then reads "Cleared after re-inspection on <date>" with the source linked. Idempotent.

alter table public.corrective_actions add column if not exists kind text not null default 'fix';
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'corrective_actions_kind_check') then
    alter table public.corrective_actions add constraint corrective_actions_kind_check check (kind in ('fix', 'revocation_order'));
  end if;
end $$;

-- A revocation order only makes sense on a licence suspension.
create or replace function private.guard_revocation_order() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.kind = 'revocation_order' and not exists (
       select 1 from public.signals s where s.id = new.signal_id and s.category = 'licence_suspended') then
    raise exception 'a revocation order must be attached to a licence suspension' using errcode = '23514';
  end if;
  return new;
end $$;
drop trigger if exists corrective_revocation_guard on public.corrective_actions;
create trigger corrective_revocation_guard before insert or update of kind, signal_id on public.corrective_actions
  for each row execute function private.guard_revocation_order();

-- Moderators review ordinary fix proof only; a revocation order needs an inspector or admin (below).
create or replace function public.moderate_corrective(p_action uuid, p_approve boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.has_role('moderator', 'admin') then raise exception 'forbidden' using errcode = '42501'; end if;
  if exists (select 1 from public.corrective_actions where id = p_action and kind = 'revocation_order') then
    raise exception 'revocation orders are decided by an inspector or admin' using errcode = '42501';
  end if;
  update public.corrective_actions
     set status = case when p_approve then 'approved' else 'rejected' end::public.corrective_status,
         reviewed_by = (select auth.uid()), reviewed_at = now()
   where id = p_action and status = 'submitted';
  if not found then raise exception 'corrective action not pending' using errcode = 'P0002'; end if;
  perform private.resolve_queue('corrective_action', p_action);
end $$;

create or replace function public.decide_revocation_order(p_action uuid, p_approve boolean, p_source_url text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.has_role('inspector', 'admin') then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_approve and (p_source_url is null or p_source_url !~ '^https://\S{4,}$' or char_length(p_source_url) > 500) then
    raise exception 'the official source URL is required' using errcode = '22023';
  end if;
  update public.corrective_actions
     set status = case when p_approve then 'verified' else 'rejected' end::public.corrective_status,
         source_url = case when p_approve then p_source_url else source_url end,
         reviewed_by = (select auth.uid()), reviewed_at = now()
   where id = p_action and kind = 'revocation_order' and status in ('submitted', 'approved');
  if not found then raise exception 'revocation order not pending' using errcode = 'P0002'; end if;
  perform private.resolve_queue('corrective_action', p_action);
end $$;
revoke all on function public.decide_revocation_order(uuid, boolean, text) from public, anon;
grant execute on function public.decide_revocation_order(uuid, boolean, text) to authenticated, service_role;
