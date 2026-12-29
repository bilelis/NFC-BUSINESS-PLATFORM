-- =============================================================================
-- NexTap - Row Level Security & Authorization Helpers
-- Migration: 20261229000002_rls_and_security.sql
--
-- Security invariants:
--   - RLS is enabled on EVERY table in `public`.
--   - `private.is_super_admin()` lives in the unexposed `private` schema with
--     `security definer` and `set search_path = ''`.
--   - Authorization reads `public.profiles.role` only — never client-editable
--     JWT claims or signup metadata.
--   - `public.get_business_slug_status(text)` returns strictly one status token
--     ('active', 'inactive', 'not_found') and leaks zero business fields.
-- =============================================================================

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated, service_role;

-- -----------------------------------------------------------------------------
-- Super admin helper (unexposed private schema)
-- -----------------------------------------------------------------------------
create or replace function private.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'super_admin'
  );
$$;

revoke all on function private.is_super_admin() from public;
grant execute on function private.is_super_admin() to anon, authenticated, service_role;

-- -----------------------------------------------------------------------------
-- Enable RLS on every public table
-- -----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.businesses enable row level security;
alter table public.business_links enable row level security;
alter table public.business_cards enable row level security;
alter table public.page_events enable row level security;
alter table public.site_settings enable row level security;
alter table public.contact_messages enable row level security;

-- Defense-in-depth: remove unnecessary anonymous access to private tables
revoke all on table public.profiles from anon;
revoke all on table public.business_cards from anon;

-- -----------------------------------------------------------------------------
-- Policies: public.profiles
--   - Authenticated users may read only their own profile row.
--   - Super admins may read, update, and delete profiles.
--   - Profile creation happens exclusively via the auth.users trigger.
--   - Regular users cannot self-promote their role.
-- -----------------------------------------------------------------------------
drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own
  on public.profiles
  for select
  to authenticated
  using (id = (select auth.uid()));

drop policy if exists profiles_select_super_admin on public.profiles;
create policy profiles_select_super_admin
  on public.profiles
  for select
  to authenticated
  using (private.is_super_admin());

drop policy if exists profiles_update_super_admin on public.profiles;
create policy profiles_update_super_admin
  on public.profiles
  for update
  to authenticated
  using (private.is_super_admin())
  with check (private.is_super_admin());

drop policy if exists profiles_delete_super_admin on public.profiles;
create policy profiles_delete_super_admin
  on public.profiles
  for delete
  to authenticated
  using (private.is_super_admin());

-- -----------------------------------------------------------------------------
-- Policies: public.businesses
--   - Public (anon & authenticated): SELECT only active businesses.
--   - Super admin: full CRUD including inactive records.
-- -----------------------------------------------------------------------------
drop policy if exists businesses_select_active_public on public.businesses;
create policy businesses_select_active_public
  on public.businesses
  for select
  to anon, authenticated
  using (is_active = true);

drop policy if exists businesses_select_super_admin on public.businesses;
create policy businesses_select_super_admin
  on public.businesses
  for select
  to authenticated
  using (private.is_super_admin());

drop policy if exists businesses_insert_super_admin on public.businesses;
create policy businesses_insert_super_admin
  on public.businesses
  for insert
  to authenticated
  with check (private.is_super_admin());

drop policy if exists businesses_update_super_admin on public.businesses;
create policy businesses_update_super_admin
  on public.businesses
  for update
  to authenticated
  using (private.is_super_admin())
  with check (private.is_super_admin());

drop policy if exists businesses_delete_super_admin on public.businesses;
create policy businesses_delete_super_admin
  on public.businesses
  for delete
  to authenticated
  using (private.is_super_admin());

-- -----------------------------------------------------------------------------
-- Policies: public.business_links
--   - Public (anon & authenticated): SELECT only enabled links whose parent
--     business is active.
--   - Super admin: full CRUD.
-- -----------------------------------------------------------------------------
drop policy if exists business_links_select_active_public on public.business_links;
create policy business_links_select_active_public
  on public.business_links
  for select
  to anon, authenticated
  using (
    is_enabled = true
    and exists (
      select 1
      from public.businesses b
      where b.id = business_links.business_id
        and b.is_active = true
    )
  );

drop policy if exists business_links_select_super_admin on public.business_links;
create policy business_links_select_super_admin
  on public.business_links
  for select
  to authenticated
  using (private.is_super_admin());

drop policy if exists business_links_insert_super_admin on public.business_links;
create policy business_links_insert_super_admin
  on public.business_links
  for insert
  to authenticated
  with check (private.is_super_admin());

drop policy if exists business_links_update_super_admin on public.business_links;
create policy business_links_update_super_admin
  on public.business_links
  for update
  to authenticated
  using (private.is_super_admin())
  with check (private.is_super_admin());

drop policy if exists business_links_delete_super_admin on public.business_links;
create policy business_links_delete_super_admin
  on public.business_links
  for delete
  to authenticated
  using (private.is_super_admin());

-- -----------------------------------------------------------------------------
-- Policies: public.business_cards
--   - Super admin only (contains internal card codes & provisioning status).
-- -----------------------------------------------------------------------------
drop policy if exists business_cards_select_super_admin on public.business_cards;
create policy business_cards_select_super_admin
  on public.business_cards
  for select
  to authenticated
  using (private.is_super_admin());

drop policy if exists business_cards_insert_super_admin on public.business_cards;
create policy business_cards_insert_super_admin
  on public.business_cards
  for insert
  to authenticated
  with check (private.is_super_admin());

drop policy if exists business_cards_update_super_admin on public.business_cards;
create policy business_cards_update_super_admin
  on public.business_cards
  for update
  to authenticated
  using (private.is_super_admin())
  with check (private.is_super_admin());

drop policy if exists business_cards_delete_super_admin on public.business_cards;
create policy business_cards_delete_super_admin
  on public.business_cards
  for delete
  to authenticated
  using (private.is_super_admin());

-- -----------------------------------------------------------------------------
-- Policies: public.page_events
--   - Public (anon & authenticated): INSERT allowed only for active businesses.
--   - Super admin: SELECT and DELETE (events are append-only; no UPDATE policy).
-- -----------------------------------------------------------------------------
drop policy if exists page_events_insert_active_public on public.page_events;
create policy page_events_insert_active_public
  on public.page_events
  for insert
  to anon, authenticated
  with check (
    exists (
      select 1
      from public.businesses b
      where b.id = page_events.business_id
        and b.is_active = true
    )
  );

drop policy if exists page_events_select_super_admin on public.page_events;
create policy page_events_select_super_admin
  on public.page_events
  for select
  to authenticated
  using (private.is_super_admin());

drop policy if exists page_events_delete_super_admin on public.page_events;
create policy page_events_delete_super_admin
  on public.page_events
  for delete
  to authenticated
  using (private.is_super_admin());

-- -----------------------------------------------------------------------------
-- Policies: public.site_settings
--   - Public (anon & authenticated): SELECT allowed for marketing config.
--   - Super admin: INSERT and UPDATE.
-- -----------------------------------------------------------------------------
drop policy if exists site_settings_select_public on public.site_settings;
create policy site_settings_select_public
  on public.site_settings
  for select
  to anon, authenticated
  using (true);

drop policy if exists site_settings_insert_super_admin on public.site_settings;
create policy site_settings_insert_super_admin
  on public.site_settings
  for insert
  to authenticated
  with check (private.is_super_admin());

drop policy if exists site_settings_update_super_admin on public.site_settings;
create policy site_settings_update_super_admin
  on public.site_settings
  for update
  to authenticated
  using (private.is_super_admin())
  with check (private.is_super_admin());

-- -----------------------------------------------------------------------------
-- Policies: public.contact_messages
--   - Public (anon & authenticated): INSERT allowed with status forced to 'new'.
--   - Super admin: SELECT, UPDATE, DELETE.
-- -----------------------------------------------------------------------------
drop policy if exists contact_messages_insert_public on public.contact_messages;
create policy contact_messages_insert_public
  on public.contact_messages
  for insert
  to anon, authenticated
  with check (status = 'new');

drop policy if exists contact_messages_select_super_admin on public.contact_messages;
create policy contact_messages_select_super_admin
  on public.contact_messages
  for select
  to authenticated
  using (private.is_super_admin());

drop policy if exists contact_messages_update_super_admin on public.contact_messages;
create policy contact_messages_update_super_admin
  on public.contact_messages
  for update
  to authenticated
  using (private.is_super_admin())
  with check (private.is_super_admin());

drop policy if exists contact_messages_delete_super_admin on public.contact_messages;
create policy contact_messages_delete_super_admin
  on public.contact_messages
  for delete
  to authenticated
  using (private.is_super_admin());

-- -----------------------------------------------------------------------------
-- Narrow public RPC: public.get_business_slug_status(p_slug text)
--   Intentionally exposed in `public` so the /[slug] route can distinguish an
--   inactive card ("Temporarily unavailable") from a missing slug (404) without
--   exposing any inactive business row data.
-- -----------------------------------------------------------------------------
create or replace function public.get_business_slug_status(p_slug text)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_normalized text;
  v_is_active boolean;
begin
  v_normalized := lower(btrim(coalesce(p_slug, '')));

  if v_normalized = '' or char_length(v_normalized) > 63 then
    return 'not_found';
  end if;

  select b.is_active
    into v_is_active
  from public.businesses b
  where b.slug = v_normalized
  limit 1;

  if not found then
    return 'not_found';
  end if;

  if v_is_active then
    return 'active';
  end if;

  return 'inactive';
end;
$$;

revoke all on function public.get_business_slug_status(text) from public;
grant execute on function public.get_business_slug_status(text) to anon, authenticated, service_role;

comment on function public.get_business_slug_status(text) is
  'Returns strictly active, inactive, or not_found for a slug without exposing business fields.';
