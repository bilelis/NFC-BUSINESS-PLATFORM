-- =============================================================================
-- NexTap - Idempotent Seed Data
-- Run manually in the Supabase SQL Editor (or via `supabase db seed`) AFTER
-- applying all migrations in `supabase/migrations/`.
--
-- Pricing values are intentionally null ("Contact us") — configure your real
-- commercial pricing from the Admin Settings screen or by updating this row.
-- =============================================================================

insert into public.site_settings (
  id,
  brand_name,
  contact_email,
  contact_whatsapp,
  pricing_plans
)
values (
  1,
  'NexTap',
  null,
  null,
  '[
    {
      "id": "starter",
      "name": "Starter",
      "tagline": "Essential NFC & QR card",
      "description": "Ideal for solo professionals, freelancers, and local shops getting started with NFC & QR.",
      "price": null,
      "price_label": "Contact us",
      "highlighted": false,
      "cta_label": "Request a Quote",
      "features": [
        "1 hosted digital business card page",
        "Custom NFC card & high-resolution QR code",
        "WhatsApp, social links & Google Reviews button",
        "Brand colors, logo & mobile-first template",
        "Privacy-first scan & click analytics"
      ]
    },
    {
      "id": "business",
      "name": "Business",
      "tagline": "Most popular for growing SMEs",
      "description": "Built for restaurants, salons, boutiques, and growing SMEs that want standout branding.",
      "price": null,
      "price_label": "Contact us",
      "highlighted": true,
      "cta_label": "Request a Quote",
      "features": [
        "Up to 5 digital business card pages or locations",
        "Full template library & custom typography",
        "Multiple NFC cards & printable QR assets",
        "Priority updates without rewriting NFC chips",
        "Detailed engagement analytics dashboard"
      ]
    },
    {
      "id": "premium",
      "name": "Premium",
      "tagline": "Multi-branch & custom rollouts",
      "description": "Tailored setup for multi-branch brands, hotels, and high-volume customer touchpoints.",
      "price": null,
      "price_label": "Contact us",
      "highlighted": false,
      "cta_label": "Talk to Us",
      "features": [
        "Unlimited business pages & managed rollouts",
        "Bespoke onboarding & design assistance",
        "Dedicated card batch provisioning & QA",
        "Phase 2 loyalty-ready architecture",
        "Dedicated support & SLA discussion"
      ]
    }
  ]'::jsonb
)
on conflict (id) do nothing;

-- =============================================================================
-- OPTIONAL SAMPLE BUSINESS DATA (commented out by default)
-- Uncomment only in local development or staging environments.
-- Replace `https://example.com` with your actual deployment URL before use.
-- =============================================================================
/*
with sample_business as (
  insert into public.businesses (
    business_name,
    slug,
    category,
    description,
    email,
    phone,
    whatsapp,
    address,
    city,
    country,
    background_color,
    primary_color,
    secondary_color,
    text_color,
    button_style,
    font_family,
    template,
    is_active
  )
  values (
    'Sample Bistro Atelier',
    'sample-bistro-atelier',
    'Restaurant & Café',
    'Seasonal neighborhood kitchen — sample record for local preview only.',
    'hello@example.com',
    '+00000000000',
    '+00000000000',
    '123 Market Street',
    'Sample City',
    'Sample Country',
    '#0E0D0C',
    '#D97706',
    '#1C1917',
    '#FAFAF9',
    'rounded',
    'playfair',
    'restaurant',
    true
  )
  on conflict (slug) do update set business_name = excluded.business_name
  returning id, slug
),
sample_links as (
  insert into public.business_links (business_id, link_type, label, url, display_order, is_enabled)
  select id, v.link_type, v.label, v.url, v.display_order, true
  from sample_business
  cross join (
    values
      ('google_reviews', 'Leave a Google Review', 'https://example.com/reviews', 0),
      ('whatsapp', 'Book via WhatsApp', 'https://wa.me/00000000000', 1),
      ('instagram', 'Follow on Instagram', 'https://instagram.com/example', 2),
      ('google_maps', 'Get Directions', 'https://maps.google.com/?q=Sample+City', 3)
  ) as v(link_type, label, url, display_order)
  where not exists (
    select 1 from public.business_links bl
    where bl.business_id = sample_business.id
  )
)
insert into public.business_cards (business_id, card_code, public_url, nfc_status)
select
  id,
  'SAMPLE-BISTRO-001',
  'https://example.com/' || slug,
  'ready'
from sample_business
on conflict (business_id) do nothing;
*/
