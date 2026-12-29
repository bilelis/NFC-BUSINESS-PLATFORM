-- =============================================================================
-- NexTap - Initial Database Schema
-- Migration: 20261229000001_initial_schema.sql
--
-- Notes:
--   - Uses built-in gen_random_uuid() (PostgreSQL 13+ / Supabase Postgres).
--   - Enables pgcrypto inside the extensions schema only if unavailable.
--   - Helper trigger functions live in the unexposed `private` schema.
--   - No visitor PII is stored in `public.page_events`.
-- =============================================================================

-- Ensure cryptographic extension is available in Supabase's standard schema
create extension if not exists pgcrypto with schema extensions;

-- Create private schema for internal helpers and trigger functions (not exposed
-- via the PostgREST Data API). Access grants are configured in migration 000002.
create schema if not exists private;
revoke all on schema private from public;

-- -----------------------------------------------------------------------------
-- Internal trigger helpers (private schema)
-- -----------------------------------------------------------------------------

create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := timezone('utc', now());
  return new;
end;
$$;

-- Automatically provision a standard 'user' profile when an auth user is created.
-- Role is intentionally hardcoded to 'user' and never derived from client-supplied
-- signup fields. Promote the first super_admin manually via the SQL Editor.
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, role)
  values (new.id, new.email, 'user')
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function private.handle_new_user() from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- 1. public.profiles
--    Links Supabase Auth users to application roles.
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  role text not null default 'user'
    constraint profiles_role_check check (role in ('super_admin', 'user')),
  created_at timestamptz not null default now()
);

comment on table public.profiles is
  'Application user profiles and authorization roles linked to auth.users.';
comment on column public.profiles.role is
  'Authoritative role checked by RLS helpers (super_admin or user).';

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- -----------------------------------------------------------------------------
-- 2. public.businesses
--    Core tenant record powering each public /[slug] digital business card.
-- -----------------------------------------------------------------------------
create table if not exists public.businesses (
  id uuid primary key default gen_random_uuid(),
  business_name text not null
    constraint businesses_name_not_empty check (char_length(btrim(business_name)) between 1 and 160),
  slug text not null
    constraint businesses_slug_key unique
    constraint businesses_slug_format_check check (
      char_length(slug) between 2 and 63
      and slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'
    )
    constraint businesses_slug_reserved_check check (
      slug not in (
        'admin',
        'api',
        'demo',
        'login',
        'logout',
        'auth',
        'robots.txt',
        'sitemap.xml',
        'favicon.ico',
        '_next',
        'static',
        'public'
      )
    ),
  category text not null
    constraint businesses_category_not_empty check (char_length(btrim(category)) between 1 and 100),
  description text,
  email text,
  phone text,
  whatsapp text,
  address text,
  city text,
  country text,
  logo_url text
    constraint businesses_logo_url_safe_check check (
      logo_url is null
      or (
        btrim(logo_url) ~* '^(https?://|/([^/]|$))'
        and btrim(logo_url) !~* '^(javascript|data|vbscript):'
      )
    ),
  cover_image_url text
    constraint businesses_cover_url_safe_check check (
      cover_image_url is null
      or (
        btrim(cover_image_url) ~* '^(https?://|/([^/]|$))'
        and btrim(cover_image_url) !~* '^(javascript|data|vbscript):'
      )
    ),
  background_image_url text
    constraint businesses_background_url_safe_check check (
      background_image_url is null
      or (
        btrim(background_image_url) ~* '^(https?://|/([^/]|$))'
        and btrim(background_image_url) !~* '^(javascript|data|vbscript):'
      )
    ),
  background_color text not null default '#0A0A0B'
    constraint businesses_bg_color_hex_check check (
      background_color ~ '^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{8})$'
    ),
  primary_color text not null default '#6366F1'
    constraint businesses_primary_color_hex_check check (
      primary_color ~ '^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{8})$'
    ),
  secondary_color text not null default '#18181B'
    constraint businesses_secondary_color_hex_check check (
      secondary_color ~ '^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{8})$'
    ),
  text_color text not null default '#FAFAFA'
    constraint businesses_text_color_hex_check check (
      text_color ~ '^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{8})$'
    ),
  button_style text not null default 'rounded'
    constraint businesses_button_style_check check (
      button_style in ('rounded', 'pill', 'sharp', 'glass', 'outline')
    ),
  font_family text not null default 'inter'
    constraint businesses_font_family_check check (
      font_family in ('inter', 'plus-jakarta', 'playfair', 'space-grotesk')
    ),
  template text not null default 'modern'
    constraint businesses_template_check check (
      template in ('minimal', 'modern', 'luxury', 'restaurant', 'retail', 'professional')
    ),
  page_config jsonb not null default '{}'::jsonb
    constraint businesses_page_config_object_check check (jsonb_typeof(page_config) = 'object'),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.businesses is
  'Digital business card profiles published at /[slug].';

drop trigger if exists trg_businesses_updated_at on public.businesses;
create trigger trg_businesses_updated_at
  before update on public.businesses
  for each row execute function private.set_updated_at();

-- -----------------------------------------------------------------------------
-- 3. public.business_links
--    Ordered action buttons/links rendered on a business card page.
-- -----------------------------------------------------------------------------
create table if not exists public.business_links (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  link_type text not null
    constraint business_links_type_check check (
      link_type in (
        'whatsapp',
        'google_reviews',
        'instagram',
        'facebook',
        'tiktok',
        'website',
        'linkedin',
        'youtube',
        'google_maps',
        'custom'
      )
    ),
  label text not null
    constraint business_links_label_not_empty check (char_length(btrim(label)) between 1 and 120),
  url text not null
    constraint business_links_url_safe_check check (
      btrim(url) <> ''
      and btrim(url) ~* '^https?://'
      and btrim(url) !~* '^(javascript|data|vbscript):'
    ),
  display_order integer not null default 0
    constraint business_links_order_non_negative check (display_order >= 0),
  is_enabled boolean not null default true,
  created_at timestamptz not null default now()
);

comment on table public.business_links is
  'Action links belonging to a business page; blocks javascript:, data:, and vbscript: URLs.';

-- -----------------------------------------------------------------------------
-- 4. public.business_cards
--    Physical NFC card & QR provisioning metadata (one card record per business).
-- -----------------------------------------------------------------------------
create table if not exists public.business_cards (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null
    constraint business_cards_business_id_key unique
    references public.businesses(id) on delete cascade,
  card_code text not null
    constraint business_cards_card_code_key unique
    constraint business_cards_code_not_empty check (char_length(btrim(card_code)) between 3 and 64),
  public_url text not null
    constraint business_cards_public_url_safe_check check (
      btrim(public_url) ~* '^https?://'
      and btrim(public_url) !~* '^(javascript|data|vbscript):'
    ),
  qr_code_url text
    constraint business_cards_qr_url_safe_check check (
      qr_code_url is null
      or (
        btrim(qr_code_url) ~* '^(https?://|/([^/]|$))'
        and btrim(qr_code_url) !~* '^(javascript|data|vbscript):'
      )
    ),
  nfc_status text not null default 'ready'
    constraint business_cards_nfc_status_check check (
      nfc_status in ('ready', 'programmed', 'active', 'disabled')
    ),
  created_at timestamptz not null default now()
);

comment on table public.business_cards is
  'NFC tag and QR code provisioning records. Never exposed to anonymous visitors.';

-- -----------------------------------------------------------------------------
-- 5. public.page_events
--    Privacy-first analytics events. NO visitor PII is ever stored here
--    (no IP addresses, user agents, emails, device IDs, or cookies).
-- -----------------------------------------------------------------------------
create table if not exists public.page_events (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  event_type text not null
    constraint page_events_type_check check (
      event_type in ('page_view', 'qr_scan', 'nfc_tap', 'link_click')
    ),
  link_type text
    constraint page_events_link_type_check check (
      link_type is null
      or (btrim(link_type) <> '' and char_length(link_type) <= 64)
    ),
  created_at timestamptz not null default now()
);

comment on table public.page_events is
  'Aggregate, PII-free interaction events (views, QR scans, NFC taps, link clicks).';

-- -----------------------------------------------------------------------------
-- 6. public.site_settings
--    Singleton row (id = 1) for public marketing branding and plan shells.
-- -----------------------------------------------------------------------------
create table if not exists public.site_settings (
  id integer primary key default 1
    constraint site_settings_singleton_check check (id = 1),
  brand_name text not null default 'NexTap'
    constraint site_settings_brand_not_empty check (char_length(btrim(brand_name)) between 1 and 80),
  contact_email text,
  contact_whatsapp text,
  pricing_plans jsonb not null default '[]'::jsonb
    constraint site_settings_pricing_array_check check (jsonb_typeof(pricing_plans) = 'array'),
  updated_at timestamptz not null default now()
);

comment on table public.site_settings is
  'Singleton marketing configuration row (id = 1).';

drop trigger if exists trg_site_settings_updated_at on public.site_settings;
create trigger trg_site_settings_updated_at
  before update on public.site_settings
  for each row execute function private.set_updated_at();

-- -----------------------------------------------------------------------------
-- 7. public.contact_messages
--    Lead/inquiry submissions sent from the public landing page contact form.
-- -----------------------------------------------------------------------------
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null
    constraint contact_messages_name_check check (char_length(btrim(name)) between 1 and 120),
  email text not null
    constraint contact_messages_email_check check (char_length(btrim(email)) between 3 and 254),
  phone text
    constraint contact_messages_phone_check check (phone is null or char_length(phone) <= 40),
  business_type text
    constraint contact_messages_business_type_check check (business_type is null or char_length(business_type) <= 100),
  message text not null
    constraint contact_messages_message_check check (char_length(btrim(message)) between 1 and 4000),
  status text not null default 'new'
    constraint contact_messages_status_check check (status in ('new', 'read', 'archived')),
  created_at timestamptz not null default now()
);

comment on table public.contact_messages is
  'Inbound inquiries submitted from the public contact form.';

-- -----------------------------------------------------------------------------
-- Indexes
-- -----------------------------------------------------------------------------
-- Note: businesses(slug) is automatically indexed by UNIQUE constraint `businesses_slug_key`.
-- Note: business_cards(business_id) is automatically indexed by UNIQUE constraint `business_cards_business_id_key`.
create index if not exists idx_businesses_category
  on public.businesses (category);

create index if not exists idx_businesses_is_active
  on public.businesses (is_active);

create index if not exists idx_business_links_business_order
  on public.business_links (business_id, display_order);

create index if not exists idx_page_events_business_created
  on public.page_events (business_id, created_at desc);

create index if not exists idx_page_events_type_created
  on public.page_events (event_type, created_at desc);

create index if not exists idx_contact_messages_status_created
  on public.contact_messages (status, created_at desc);
