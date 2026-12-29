-- =============================================================================
-- NexTap - Supabase Storage Bucket & Policies
-- Migration: 20261229000003_storage_buckets.sql
--
-- Notes:
--   - Creates/updates public read bucket `business-assets` for logos, covers,
--     and backgrounds (5 MB max; PNG, JPEG, WebP, SVG).
--   - Storage upsert requires SELECT + INSERT + UPDATE policies for the writer.
--   - All write operations (INSERT, UPDATE, DELETE) require super_admin role.
--   - Security note: if allowing SVG uploads, serve/sanitize untrusted SVGs
--     carefully and restrict uploads strictly to authenticated super_admins.
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'business-assets',
  'business-assets',
  true,
  5242880,
  array['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']
)
on conflict (id) do update set
  name = excluded.name,
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Public read access for published business card imagery
drop policy if exists public_select_business_assets on storage.objects;
create policy public_select_business_assets
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'business-assets');

-- Explicit super_admin SELECT policy (paired with INSERT + UPDATE for upsert support)
drop policy if exists super_admin_select_business_assets on storage.objects;
create policy super_admin_select_business_assets
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'business-assets'
    and private.is_super_admin()
  );

-- Super admin upload access
drop policy if exists super_admin_insert_business_assets on storage.objects;
create policy super_admin_insert_business_assets
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'business-assets'
    and private.is_super_admin()
  );

-- Super admin replace/upsert access
drop policy if exists super_admin_update_business_assets on storage.objects;
create policy super_admin_update_business_assets
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'business-assets'
    and private.is_super_admin()
  )
  with check (
    bucket_id = 'business-assets'
    and private.is_super_admin()
  );

-- Super admin delete access
drop policy if exists super_admin_delete_business_assets on storage.objects;
create policy super_admin_delete_business_assets
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'business-assets'
    and private.is_super_admin()
  );
