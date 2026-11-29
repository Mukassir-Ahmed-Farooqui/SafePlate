-- Storage: raw evidence is PRIVATE. Clients never write to storage directly; the server issues one-time
-- signed upload URLs (after auth, zod, rate limit) for paths it chooses: <purpose>/<user_id>/<uuid>.<ext>.
-- Public photos are re-encoded copies with all metadata (incl. GPS) stripped, written by the server only
-- after a moderator approves the report.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('evidence-raw', 'evidence-raw', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']),
       ('evidence-public', 'evidence-public', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Staff may read raw evidence (to review it). No client insert/update/delete policies exist on either bucket.
create policy evidence_raw_staff_read on storage.objects for select to authenticated
  using (bucket_id = 'evidence-raw' and private.has_role('moderator', 'admin', 'inspector'));
