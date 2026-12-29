-- =============================================================================
-- NexTap - PME Photo Gallery Support
-- Migration: 20261229000005_gallery_images.sql
--
-- Adds `gallery_images` JSONB array column on `public.businesses` to store
-- ordered photo gallery items [{ "url": "https://...", "caption": "..." }]
-- uploaded to the `business-assets` Supabase Storage bucket.
-- =============================================================================

alter table public.businesses
  add column if not exists gallery_images jsonb not null default '[]'::jsonb;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'businesses_gallery_images_array_check'
  ) then
    alter table public.businesses
      add constraint businesses_gallery_images_array_check
      check (jsonb_typeof(gallery_images) = 'array');
  end if;
end $$;

comment on column public.businesses.gallery_images is
  'Ordered JSON array of gallery items [{ url, caption? }] stored in Supabase Storage.';
