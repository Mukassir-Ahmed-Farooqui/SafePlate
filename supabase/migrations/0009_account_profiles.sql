-- Account settings on the profile row: home area, preferred UI language and a soft-delete marker.
-- Users may update only display_name, home_area_id and preferred_locale on their own row (column grant +
-- existing profiles_update_own policy). role and deleted_at stay writable only by SECURITY DEFINER code /
-- the service role. Idempotent.
alter table public.profiles add column if not exists home_area_id uuid references public.areas (id) on delete set null;
alter table public.profiles add column if not exists preferred_locale text;
alter table public.profiles add column if not exists deleted_at timestamptz;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_preferred_locale_check') then
    alter table public.profiles add constraint profiles_preferred_locale_check
      check (preferred_locale is null or preferred_locale in ('en', 'hi', 'te', 'ur'));
  end if;
end $$;

grant update (display_name, home_area_id, preferred_locale) on public.profiles to authenticated;
