# Database Architecture & Security — NexTap

This document describes the Supabase PostgreSQL schema, Row Level Security (RLS) policies, Storage rules, indexes, and Phase 2 loyalty preparation for **NexTap**.

> **Status note:** Migrations are provided as SQL files under [`supabase/migrations/`](../supabase/migrations/). They have not been executed against a live Supabase project from this repository.

## Migration Order

| Order | File | Purpose |
| :--- | :--- | :--- |
| 1 | `supabase/migrations/20261229000001_initial_schema.sql` | `private` schema, trigger helpers, 7 MVP tables, constraints, and indexes |
| 2 | `supabase/migrations/20261229000002_rls_and_security.sql` | `private.is_super_admin()`, RLS enablement, table policies, and `public.get_business_slug_status()` RPC |
| 3 | `supabase/migrations/20261229000003_storage_buckets.sql` | `business-assets` public-read Storage bucket and `storage.objects` policies |
| 4 | `supabase/migrations/20261229000004_phase2_loyalty_prep.sql` | Phase 2 loyalty schema preparation (inactive in MVP UI, `super_admin` RLS only) |
| Seed | `supabase/seed.sql` | Idempotent default `site_settings` row (`id = 1`) with placeholder `"Contact us"` plan shells |

---

## Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "provisions (trigger)"
    BUSINESSES ||--o{ BUSINESS_LINKS : "has ordered"
    BUSINESSES ||--o| BUSINESS_CARDS : "has NFC/QR record"
    BUSINESSES ||--o{ PAGE_EVENTS : "records aggregate"

    BUSINESSES ||--o| LOYALTY_PROGRAMS : "Phase 2 optional"
    LOYALTY_PROGRAMS ||--o{ LOYALTY_MEMBERS : "enrolls"
    LOYALTY_MEMBERS ||--o{ LOYALTY_TRANSACTIONS : "tracks"
    LOYALTY_PROGRAMS ||--o{ LOYALTY_TRANSACTIONS : "scopes"
    AUTH_USERS ||--o{ LOYALTY_TRANSACTIONS : "created_by"

    PROFILES {
        uuid id PK
        text email
        text role "super_admin | user"
        timestamptz created_at
    }

    BUSINESSES {
        uuid id PK
        text business_name
        text slug UK
        text category
        text description
        text email
        text phone
        text whatsapp
        text address
        text city
        text country
        text logo_url
        text cover_image_url
        text background_image_url
        text background_color
        text primary_color
        text secondary_color
        text text_color
        text button_style
        text font_family
        text template
        jsonb page_config
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }

    BUSINESS_LINKS {
        uuid id PK
        uuid business_id FK
        text link_type
        text label
        text url
        int display_order
        boolean is_enabled
        timestamptz created_at
    }

    BUSINESS_CARDS {
        uuid id PK
        uuid business_id FK,UK
        text card_code UK
        text public_url
        text qr_code_url
        text nfc_status
        timestamptz created_at
    }

    PAGE_EVENTS {
        uuid id PK
        uuid business_id FK
        text event_type "page_view | qr_scan | nfc_tap | link_click"
        text link_type
        timestamptz created_at
    }

    SITE_SETTINGS {
        int id PK "singleton = 1"
        text brand_name
        text contact_email
        text contact_whatsapp
        jsonb pricing_plans
        timestamptz updated_at
    }

    CONTACT_MESSAGES {
        uuid id PK
        text name
        text email
        text phone
        text business_type
        text message
        text status "new | read | archived"
        timestamptz created_at
    }

    LOYALTY_PROGRAMS {
        uuid id PK
        uuid business_id FK,UK
        text program_name
        int stamps_required
        text reward_description
        text terms
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }

    LOYALTY_MEMBERS {
        uuid id PK
        uuid program_id FK
        text member_code UK
        text display_name
        text contact_ref
        int stamps_balance
        int rewards_redeemed
        timestamptz consent_given_at
        timestamptz created_at
        timestamptz updated_at
    }

    LOYALTY_TRANSACTIONS {
        uuid id PK
        uuid member_id FK
        uuid program_id FK
        text transaction_type
        int points_delta
        text note
        uuid created_by FK
        timestamptz created_at
    }
```

---

## Table Dictionary

### MVP Tables (`public` schema)

1. **`public.profiles`**
   - Mirrors `auth.users` via `private.handle_new_user()` trigger (`ON DELETE CASCADE`).
   - `role` is constrained to `'super_admin'` or `'user'` and defaults strictly to `'user'`.
   - New signups can never set their own role; the first `super_admin` is promoted manually in SQL Editor.

2. **`public.businesses`**
   - Stores each published digital business card served at `/{slug}`.
   - `slug` enforces:
     - `UNIQUE` constraint (`businesses_slug_key`)
     - Lowercase alphanumeric + hyphen format: `^[a-z0-9]+(?:-[a-z0-9]+)*$` (length 2–63)
     - Reserved-slug rejection: `admin`, `api`, `demo`, `login`, `logout`, `auth`, `robots.txt`, `sitemap.xml`, `favicon.ico`, `_next`, `static`, `public`
   - Color columns (`background_color`, `primary_color`, `secondary_color`, `text_color`) enforce `#RGB`, `#RRGGBB`, or `#RRGGBBAA` hex format.
   - Image URL columns (`logo_url`, `cover_image_url`, `background_image_url`) allow only `http://`, `https://`, or safe single-slash relative paths (`/`) — blocking `javascript:`, `data:`, `vbscript:`, and protocol-relative (`//`) URLs.
   - `button_style`: `rounded | pill | sharp | glass | outline`
   - `font_family`: `inter | plus-jakarta | playfair | space-grotesk`
   - `template`: `minimal | modern | luxury | restaurant | retail | professional`
   - `page_config`: JSONB object (`jsonb_typeof = 'object'`) for future/template layout options.
   - `updated_at`: automatically refreshed by trigger `trg_businesses_updated_at` (`private.set_updated_at()`).

3. **`public.business_links`**
   - Ordered action buttons attached to a business (`ON DELETE CASCADE`).
   - `link_type`: `whatsapp | google_reviews | instagram | facebook | tiktok | website | linkedin | youtube | google_maps | custom`
   - `url`: strictly requires `http://` or `https://` and blocks `javascript:`, `data:`, and `vbscript:`.
   - `display_order`: non-negative integer (`>= 0`).

4. **`public.business_cards`**
   - One-to-one NFC card and QR provisioning metadata per business (`business_id UNIQUE`, `card_code UNIQUE`).
   - `nfc_status`: `ready | programmed | active | disabled`
   - Not publicly readable; admin-only.

5. **`public.page_events`**
   - Aggregate interaction telemetry (`page_view | qr_scan | nfc_tap | link_click`).
   - **Privacy-by-design:** contains **no visitor PII** (no IP addresses, user agents, emails, device IDs, or tracking cookies).
   - Append-only for public visitors (only `INSERT` allowed for active businesses; no `UPDATE` policy).

6. **`public.site_settings`**
   - Singleton row (`id = 1` enforced by check constraint).
   - Stores brand name, optional contact channels, and configurable `pricing_plans` JSONB array.
   - Seeded with placeholder `"Contact us"` plans (`price: null`).

7. **`public.contact_messages`**
   - Inbound inquiries from the public landing page contact form.
   - `status`: `new | read | archived`
   - Public inserts are constrained by RLS to `status = 'new'`.

---

## Row Level Security (RLS) Matrix

RLS is enabled on **every** table in `public` (all 7 MVP tables + all 3 Phase 2 tables).

| Table | `anon` (Public Visitor) | `authenticated` (Standard `user`) | `super_admin` |
| :--- | :--- | :--- | :--- |
| `profiles` | None (revoked) | `SELECT` own row only | `SELECT`, `UPDATE`, `DELETE` all |
| `businesses` | `SELECT` where `is_active = true` | `SELECT` where `is_active = true` | `SELECT`, `INSERT`, `UPDATE`, `DELETE` all |
| `business_links` | `SELECT` where `is_enabled = true` AND parent business `is_active = true` | Same as `anon` | `SELECT`, `INSERT`, `UPDATE`, `DELETE` all |
| `business_cards` | None (revoked) | None | `SELECT`, `INSERT`, `UPDATE`, `DELETE` all |
| `page_events` | `INSERT` only where parent business `is_active = true` | Same as `anon` | `SELECT`, `DELETE` (append-only; no `UPDATE`) |
| `site_settings` | `SELECT` | `SELECT` | `SELECT`, `INSERT`, `UPDATE` |
| `contact_messages` | `INSERT` only with `status = 'new'` | Same as `anon` | `SELECT`, `UPDATE`, `DELETE` |
| `loyalty_programs` (P2) | None (revoked) | None | `SELECT`, `INSERT`, `UPDATE`, `DELETE` all |
| `loyalty_members` (P2) | None (revoked) | None | `SELECT`, `INSERT`, `UPDATE`, `DELETE` all |
| `loyalty_transactions` (P2) | None (revoked) | None | `SELECT`, `INSERT`, `UPDATE`, `DELETE` all |

### Authorization Helper (`private.is_super_admin()`)

- Lives in the **unexposed `private` schema** (never in `public`).
- Defined as `LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''`.
- Queries `public.profiles` where `id = (select auth.uid()) AND role = 'super_admin'`.
- Using `(select auth.uid())` allows PostgreSQL to cache the result per statement instead of re-evaluating per row.
- Never uses `user_metadata` / `raw_user_meta_data` for authorization.

### Public RPC (`public.get_business_slug_status(p_slug text)`)

- Intentionally exposed in `public` so the `/{slug}` server route can render a clean "Card temporarily unavailable" state for deactivated businesses instead of a generic 404.
- Uses `SECURITY DEFINER SET search_path = ''` and returns **strictly** one of three status strings: `'active'`, `'inactive'`, or `'not_found'`.
- Leaks zero business details (no name, contact info, links, or IDs).
- `EXECUTE` revoked from `public` and granted only to `anon`, `authenticated`, and `service_role`.

---

## Indexes

| Table | Index / Constraint | Columns | Purpose |
| :--- | :--- | :--- | :--- |
| `businesses` | `businesses_slug_key` (unique) | `(slug)` | Fast public route lookup & uniqueness |
| `businesses` | `idx_businesses_category` | `(category)` | Admin category filtering |
| `businesses` | `idx_businesses_is_active` | `(is_active)` | Active/inactive filtering & RLS checks |
| `business_links` | `idx_business_links_business_order` | `(business_id, display_order)` | Ordered link list rendering |
| `business_cards` | `business_cards_business_id_key` (unique) | `(business_id)` | 1:1 business card lookup |
| `business_cards` | `business_cards_card_code_key` (unique) | `(card_code)` | Physical card code lookup |
| `page_events` | `idx_page_events_business_created` | `(business_id, created_at desc)` | Per-business analytics time ranges |
| `page_events` | `idx_page_events_type_created` | `(event_type, created_at desc)` | Global event breakdown & dashboards |
| `contact_messages` | `idx_contact_messages_status_created` | `(status, created_at desc)` | Admin inbox filtering by status |
| `loyalty_programs` | `loyalty_programs_business_id_key` (unique) | `(business_id)` | 1:1 program per business (Phase 2) |
| `loyalty_members` | `loyalty_members_program_id_idx` (`idx_loyalty_members_program_id`) | `(program_id)` | Program member listing (Phase 2) |
| `loyalty_transactions` | `idx_loyalty_transactions_member_created` | `(member_id, created_at desc)` | Member stamp history (Phase 2) |
| `loyalty_transactions` | `idx_loyalty_transactions_program_created` | `(program_id, created_at desc)` | Program audit log (Phase 2) |

---

## Storage Configuration (`business-assets`)

Defined in `supabase/migrations/20261229000003_storage_buckets.sql`:

- **Bucket ID / name:** `business-assets`
- **Public read:** `true` (serves published business logos, cover images, and backgrounds)
- **Max file size:** `5242880` bytes (5 MB)
- **Allowed MIME types:** `image/png`, `image/jpeg`, `image/webp`, `image/svg+xml`

### `storage.objects` Policies

| Policy | Operation | Role | Condition |
| :--- | :--- | :--- | :--- |
| `public_select_business_assets` | `SELECT` | `anon`, `authenticated` | `bucket_id = 'business-assets'` |
| `super_admin_select_business_assets` | `SELECT` | `authenticated` | `bucket_id = 'business-assets' AND private.is_super_admin()` |
| `super_admin_insert_business_assets` | `INSERT` | `authenticated` | `bucket_id = 'business-assets' AND private.is_super_admin()` |
| `super_admin_update_business_assets` | `UPDATE` | `authenticated` | `bucket_id = 'business-assets' AND private.is_super_admin()` |
| `super_admin_delete_business_assets` | `DELETE` | `authenticated` | `bucket_id = 'business-assets' AND private.is_super_admin()` |

> **Upsert requirement:** In Supabase Storage, overwriting/upserting an object requires `SELECT` + `INSERT` + `UPDATE` policies. All three are explicitly configured for `super_admin`.
>
> **SVG caution:** Because `image/svg+xml` is enabled for crisp vector logos, only trusted `super_admin` operators may upload files. Never allow untrusted public users to upload raw SVGs without sanitization or converting to raster images.

---

## Security Guarantees Summary

1. **RLS everywhere:** Every table in `public` has `ENABLE ROW LEVEL SECURITY`.
2. **No `user_metadata` trust:** Authorization relies strictly on `public.profiles.role`, never on user-editable `user_metadata` / `raw_user_meta_data` JWT claims.
3. **Hardened `SECURITY DEFINER`:** Internal helpers stay in unexposed `private` schema with `SET search_path = ''`. The single public RPC (`get_business_slug_status`) returns only a status enum string.
4. **Privilege escalation blocked:** Users cannot insert or update their own `profiles.role`. The `auth.users` trigger always inserts `'user'`.
5. **Safe URL constraints:** Database check constraints mirror Zod validation to reject `javascript:`, `data:`, and `vbscript:` URLs (and protocol-relative `//` image URLs).
6. **Zero visitor PII:** `page_events` stores only `business_id`, `event_type`, optional `link_type`, and `created_at`.

---

## Phase 2 Loyalty Prep (Compliance Boundary)

`supabase/migrations/20261229000004_phase2_loyalty_prep.sql` prepares three tables (`loyalty_programs`, `loyalty_members`, `loyalty_transactions`) locked down to `super_admin` only.

- **Strict separation from Google Reviews:** Loyalty programs are exclusively for genuine repeat-visit stamps and redemptions.
- **No review gating or incentivization:** Stamps, points, discounts, or rewards must **never** be tied to, conditioned on, or awarded for positive Google Reviews, star ratings, or review submissions. This protects business clients under Google Maps User Contributed Content policies and consumer protection regulations.
