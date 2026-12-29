# NexTap — QA & Verification Report

**Date:** 2026-12-29  
**Workspace:** `c:\Users\LOQ\Desktop\PME review`  
**Git Branch:** `main`  
**Remote (`origin`):** `https://github.com/bilelis/NFC-BUSINESS-PLATFORM.git` (not pushed)  
**Verified By:** `@verifier` (automated tests, static checks, security audit, and local production-server HTTP verification)

---

## 1. Environment Facts

| Item | Value |
| --- | --- |
| Operating System | Windows (PowerShell 5.1) |
| Node.js | `v24.8.0` |
| npm | `11.12.1` |
| Next.js | `15.5.31` (declared `^15.5.31`) |
| Vitest | `5.1.2` |
| `.env.local` present | **No** (`False`) |
| Live Supabase credentials | **Not configured** (`supabaseConfigured: false`, `databaseConnected: false`) |
| Live Vercel deployment | **Not executed** |

> **Honesty note:** No live Supabase project, Auth user, Storage bucket, or Vercel deployment was accessible during this run. All checks below reflect local verification only.

---

## 2. Exact Commands Run & Results

| Command | Exit Code | Result |
| --- | --- | --- |
| `npx vitest run` | `0` | **5 test files passed (5), 42 tests passed (42)** in 604ms |
| `npx tsc --noEmit` | `0` | **0 TypeScript errors** |
| `npm run lint` (`eslint .`) | `0` | **0 ESLint errors, 0 warnings** |
| `npm run build` (`next build`) | `0` | **Compiled & built all 13 static/SSG/dynamic routes cleanly** |
| Live `next start -p 3011` / `3012` HTTP suite | `0` | **All 20 endpoint checks passed**; server stopped cleanly (`PORT_3011_LISTENING=False`, `PORT_3012_LISTENING=False`) |
| Secret & metadata scan across `src/` | `0` | **No hardcoded secrets**, no `NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY`, no `user_metadata` authorization usage |
| `git status` check | `0` | **`.env.local` absent/untracked**; no stray temp files in workspace |

---

## 3. Automated Test Suite Breakdown (`src/__tests__/`)

Total: **5 files, 42 tests passed (0 failed, 0 skipped)**

| Test File | Tests | Coverage |
| --- | --- | --- |
| `src/__tests__/validations.test.ts` | 16 | Business schema defaults & full payload, all `RESERVED_SLUGS` rejected, slug lowercase normalization & invalid format rejection, blocking `javascript:`/`data:`/`vbscript:`/`file:`/`ftp:`/`//` URLs, hex color validation, image upload MIME types & 5 MB boundary, WhatsApp normalization & partial updates, contact schema & status enum, event schema & analytics query range, site settings & nullable pricing plans |
| `src/__tests__/qr.test.ts` | 4 | Real `qrcode` PNG buffer (verified 8-byte PNG magic signature), PNG DataURL (decoded & magic-byte verified), SVG string (`<svg>`, `</svg>`, `viewBox=`), empty/whitespace input rejection |
| `src/__tests__/rate-limit.test.ts` | 5 | Sliding-window allow + remaining decrement, block over limit with `resetAt`, reset after window expires (fake timers), distinct key & namespace isolation, `x-forwarded-for` / `x-real-ip` / `anonymous` client key extraction |
| `src/__tests__/utils.test.ts` | 9 | `slugify()` (accents, punctuation, 64-char truncation), `formatUrl()` (bare domain, `http/https`, `//`, unsafe schemes), `getPublicBusinessUrl()` (canonical + `?src=qr`/`?src=nfc`), `isValidHexColor()` (3/6/8-digit valid & invalid), `safeHref()` (safe protocols vs XSS neutralization to `#`) |
| `src/__tests__/sql-migrations.test.ts` | 8 | Migration count >= 4, `ENABLE ROW LEVEL SECURITY` on all 10 `public.*` tables, zero `user_metadata`/`raw_user_meta_data` references, `private.is_super_admin()` with `SECURITY DEFINER` + `SET search_path = ''`, `business-assets` storage bucket with `SELECT`/`INSERT`/`UPDATE`/`DELETE` policies, zero PII columns in `public.page_events`, `public.get_business_slug_status` RPC returning only `'active' | 'inactive' | 'not_found'`, Phase 2 loyalty tables with explicit Google Reviews separation comments |

---

## 4. Live Production-Server HTTP Verification

Executed against a production build (`node node_modules/next/dist/bin/next start -H 127.0.0.1`) with no `.env.local` configured. Background server processes were terminated in a `finally` block and verified stopped afterwards.

| Request | Expected | Actual | Verification Details |
| --- | --- | --- | --- |
| `GET /` | `200` | **`200`** | Rendered 119,617 bytes; `<h1>` text matches `"Your Business. One Smart Connection."` |
| `GET /demo/restaurant` | `200` | **`200`** | 44,671 bytes; demo switcher/banner present |
| `GET /demo/boutique` | `200` | **`200`** | 44,050 bytes; demo switcher/banner present |
| `GET /demo/barbershop` | `200` | **`200`** | 42,210 bytes; demo switcher/banner present |
| `GET /demo/beauty-salon` | `200` | **`200`** | 42,910 bytes; demo switcher/banner present |
| `GET /admin/login` | `200` | **`200`** | 23,553 bytes; clean login / setup state |
| `GET /admin` (unauth, no Supabase) | Auth/setup gate, no leak | **`200`** | Clean setup-required gate rendered; **does not leak KPIs or table** (`admin_leaks_kpis=False`, `admin_has_setup_or_login_gate=True`) |
| `GET /api/admin/businesses` (unauth) | `401` or `503` | **`503`** | JSON error `"Supabase is not configured..."` (never `200`) |
| `GET /api/admin/analytics` (unauth) | `401` or `503` | **`503`** | JSON error `"Supabase is not configured..."` (never `200`) |
| `GET /api/admin/settings` (unauth) | `401` or `503` | **`503`** | JSON error `"Supabase is not configured..."` (never `200`) |
| `GET /api/health` | `200` JSON | **`200`** | `{"status":"ok","supabaseConfigured":false,"databaseConnected":false,"timestamp":"..."}` (no secrets) |
| `GET /api/qr/amine-barber?format=png` | `200 image/png` | **`200`** | `image/png`, 3,294 bytes, valid PNG signature `89 50 4E 47 0D 0A 1A 0A` |
| `GET /api/qr/amine-barber?format=svg` | `200 image/svg+xml` | **`200`** | `image/svg+xml; charset=utf-8`, contains `<svg` |
| `GET /api/qr/invalid!!slug` | `400` | **`400`** | `{"success":false,"error":"Invalid business slug format."}` |
| `POST /api/events` (invalid Zod payload) | `400` | **`400`** | Zod field errors for `business_id` and `event_type` |
| `POST /api/events` (valid payload, no DB) | `503` | **`503`** | `{"success":false,"error":"Database is not yet configured."}` |
| `POST /api/contact` (invalid Zod payload) | `400` | **`400`** | Zod field errors for `name`, `email`, `message` |
| `POST /api/contact` (valid payload, no DB) | `503` JSON | **`503`** | `{"success":false,"error":"Database is not yet configured. Please configure Supabase or contact via WhatsApp."}` |
| `GET /nonexistent-slug-xyz` | `404` | **`404`** | 14,476 bytes custom 404 page |
| `GET /robots.txt` | `200` | **`200`** | Includes `Disallow: /admin`, `Disallow: /admin/`, `Disallow: /api`, `Disallow: /api/` |
| `GET /sitemap.xml` | `200` | **`200`** | Includes `/demo/` routes |

---

## 5. Security & RLS Static Audit Results

| Check | Status | Notes |
| --- | --- | --- |
| Hardcoded secrets / JWTs in `src/` | **PASS** | `NO_HARDCODED_SECRETS_FOUND` |
| `NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY` | **PASS** | 0 occurrences anywhere in `src/` |
| `SUPABASE_SERVICE_ROLE_KEY` scope | **PASS** | Read only in `src/lib/env.ts`; used only in server-only `createServiceClient()` (`src/lib/supabase/server.ts`), which throws if called in the browser |
| `user_metadata` / `raw_user_meta_data` usage | **PASS** | 0 occurrences in SQL migrations; mentioned only in a comment in `src/lib/supabase/admin.ts` stating it is never trusted |
| Every `/api/admin/**` route guarded by `requireSuperAdmin()` | **PASS** | Verified via literal path scan: `analytics` (GET), `businesses` (GET/POST), `businesses/[id]` (GET/PATCH/DELETE), `settings` (GET/PATCH), `upload` (POST/DELETE) |
| `ENABLE ROW LEVEL SECURITY` on all `public.*` tables | **PASS** | Verified by automated test across all 10 tables (7 MVP + 3 Phase 2 loyalty) |
| `private.is_super_admin()` security hardening | **PASS** | In unexposed `private` schema, `SECURITY DEFINER`, `SET search_path = ''`, queries `public.profiles` |
| `business-assets` storage policies | **PASS** | Explicit `SELECT`, `INSERT`, `UPDATE`, and `DELETE` policies on `storage.objects` |
| `public.page_events` PII check | **PASS** | Only `id`, `business_id`, `event_type`, `link_type`, `created_at` (no IP, user agent, email, device ID, or fingerprint) |
| `public.get_business_slug_status(text)` | **PASS** | `SET search_path = ''`; returns strictly `'active'`, `'inactive'`, or `'not_found'` |
| Phase 2 loyalty compliance | **PASS** | Explicit SQL comments separating loyalty from Google Reviews (never rewards positive reviews) |
| `.env.local` git safety | **PASS** | File does not exist and is not tracked in git |

---

## 6. Verified Locally vs Requires Live Credentials

### Verified Locally
- Full TypeScript compilation (`tsc --noEmit`), ESLint (`npm run lint`), and Next.js 15 production build (`npm run build`).
- 42/42 automated unit & static SQL security tests via Vitest.
- Real QR PNG/DataURL/SVG generation (including PNG magic-byte validation).
- All marketing, demo, login, unconfigured admin gate, 404, robots.txt, sitemap.xml, QR API, health API, unauthenticated admin API rejection (`503`), and public POST Zod validation (`400`) + unconfigured DB handling (`503`).
- Static security scan of `src/` and `supabase/migrations/*.sql`.
- Clean workspace git status (no `.env.local`, no stray test artifacts).

### Requires Live Supabase / Vercel Credentials (Not Tested Here)
- Executing `supabase/migrations/*.sql` and `supabase/seed.sql` against a live PostgreSQL instance (syntax & constraint enforcement at runtime, triggers `on_auth_user_created`, `trg_*_updated_at`).
- Live RLS enforcement tests using real `anon`, regular `authenticated`, and `super_admin` JWTs (verifying inactive businesses/links are hidden, regular users get `403` on `/api/admin/*`, and `get_business_slug_status` RPC works).
- Real Supabase Auth email/password sign-in, session refresh in `src/middleware.ts`, and `307` redirect from `/admin` to `/admin/login` when credentials are present.
- Live CRUD persistence for `businesses`, `business_links`, `business_cards`, `site_settings`, `contact_messages`, and `page_events`.
- Live Supabase Storage upload, upsert/replace, public read, and deletion inside `business-assets`.
- Production Vercel deployment, custom domain DNS/TLS, and physical NFC card tap testing on iOS and Android devices.

---

## 7. Minor Findings & Advisories (Non-Blocking)

1. **Slug max-length mismatch (64 vs 63 chars):** `slugSchema` (`src/lib/validations/business.ts`), `slugify()` (`src/lib/utils.ts`), and `src/app/api/qr/[slug]/route.ts` allow up to **64** characters, whereas PostgreSQL `businesses_slug_format_check` (`supabase/migrations/20261229000001_initial_schema.sql`) and `public.get_business_slug_status` (`20261229000002_rls_and_security.sql`) cap slugs at **63** characters. A 64-character slug would pass Zod validation and fail the DB `CHECK` constraint. Aligning app validation/slugify to `63` is recommended.
2. **Hex color length variance:** `hexColorSchema` accepts 3- or 6-digit hex colors, while `isValidHexColor()` and the SQL `CHECK` constraint also allow 8-digit hex (alpha). Harmless (app input is stricter), noted for consistency.
3. **Next.js build warning — multiple lockfiles:** `next build` detected `C:\Users\LOQ\package-lock.json` alongside this repo's `package-lock.json`. Setting `outputFileTracingRoot` in `next.config.ts` silences this warning.
4. **Vitest configLoader warning:** Vitest `5.1.2` prints an advisory about ESM syntax in `vitest.config.ts` loaded as CommonJS. Using `vitest.config.mts` or `"type": "module"` suppresses it.
5. **Initial QA script observation:** Headline `"Your Business. One Smart Connection."` is split across inline markup (`Your Business. <span class="gradient-text">One Smart Connection.</span>`), which passed rendered text verification.

---

## 8. Live Supabase Verification (via Supabase MCP)

**Date:** 2026-12-29  
**Supabase Project:** `nextap-nfc-saas` (ref: `ldokmqoiuwlnphedykwp`, region: `eu-west-3`, Postgres 17, org: `ai flow` — Free tier)  
**Project URL:** `https://ldokmqoiuwlnphedykwp.supabase.co`  
**Auth Mode:** Publishable key (`sb_publishable_...`) stored only in git-ignored `.env.local` (no secret/service-role key committed or placed in client code).

### Applied Migrations & Seed
1. `initial_schema` (`supabase/migrations/20261229000001_initial_schema.sql`) — **PASS**
2. `rls_and_security` (`supabase/migrations/20261229000002_rls_and_security.sql`) — **PASS**
3. `storage_buckets` (`supabase/migrations/20261229000003_storage_buckets.sql`) — **PASS**
4. `phase2_loyalty_prep` (`supabase/migrations/20261229000004_phase2_loyalty_prep.sql`) — **PASS**
5. `supabase/seed.sql` — **PASS** (`site_settings` row `id = 1` with 3 configurable `"Contact us"` plans)

### Database & Bucket Checks
- `pg_tables`: **10/10** `public` tables have `rowsecurity = true`.
- `storage.buckets`: `business-assets` exists (`public = true`, `file_size_limit = 5242880`).
- `public.get_business_slug_status('does-not-exist')` → `'not_found'`.

### Live Supabase Advisors (`get_advisors`)
- **Security (0 ERROR, 2 WARN — intentional):**
  - `anon_security_definer_function_executable` & `authenticated_security_definer_function_executable` on `public.get_business_slug_status(p_slug text)`. This RPC is intentionally public and `SECURITY DEFINER` (with `SET search_path = ''`) so `/[slug]` can distinguish `'inactive'` from `'not_found'` without exposing any business fields. Remediation docs: [lint 0028](https://supabase.com/docs/guides/database/database-linter?lint=0028_anon_security_definer_function_executable), [lint 0029](https://supabase.com/docs/guides/database/database-linter?lint=0029_authenticated_security_definer_function_executable).
- **Performance (0 ERROR, 3 WARN, 10 INFO — non-blocking on new DB):**
  - `multiple_permissive_policies` (3 tables: `business_links`, `businesses`, `profiles` have separate readable `public` vs `super_admin` `SELECT` policies) — [lint 0006](https://supabase.com/docs/guides/database/database-linter?lint=0006_multiple_permissive_policies).
  - `unindexed_foreign_keys` (1 INFO: Phase 2 `loyalty_transactions.created_by`) — [lint 0001](https://supabase.com/docs/guides/database/database-linter?lint=0001_unindexed_foreign_keys).
  - `unused_index` (9 INFO: expected on a freshly created database) — [lint 0005](https://supabase.com/docs/guides/database/database-linter?lint=0005_unused_index).

### Live Production-Server HTTP & RLS Checks (with `.env.local`)
| Check | Expected | Actual |
| --- | --- | --- |
| `GET /api/health` | `200`, `supabaseConfigured: true`, `databaseConnected: true` | **`200` PASS** |
| `GET /` | `200` rendering live seeded `site_settings` plans | **`200` PASS** (`Starter`, `Contact us` present) |
| `GET /admin` (unauthenticated) | `307` redirect to `/admin/login` | **`307` PASS** (`http://localhost:3015/admin/login?next=%2Fadmin`) |
| `GET /api/admin/businesses` (unauthenticated) | `401` JSON | **`401` PASS** (`Authentication required.`) |
| `GET /nonexistent-slug-xyz` | `404` | **`404` PASS** |
| `POST /api/contact` (valid JSON) | `201` + row persisted in `contact_messages` | **`500` → Fixed → `201` PASS** (row verified via SQL with `status = 'new'`, then deleted) |
| REST `anon` `SELECT` on `contact_messages` | Empty / blocked | **`[]` (HTTP 200) PASS** |
| REST `anon` `SELECT` on `page_events` | Empty / blocked | **`[]` (HTTP 200) PASS** |
| REST `anon` `SELECT` on `site_settings` | Public singleton row | **`[{"id":1,"brand_name":"NexTap"}]` (HTTP 200) PASS** |

### Bug Caught & Fixed During Live Testing
- **`src/app/api/contact/route.ts`**: Previously chained `.select("id").single()` after `.insert(...)` on `public.contact_messages`. Because `anon` intentionally has `INSERT`-only RLS (no `SELECT` policy), PostgreSQL rejected the `RETURNING` clause (`500`). Removed `.select("id").single()`, rebuilt, and re-verified `HTTP 201` with confirmed DB persistence and cleanup.

### Still Pending User Action
- Create the first Supabase Auth user and promote `public.profiles.role = 'super_admin'` to test authenticated `/admin` CRUD, Storage uploads, and live analytics charts.
- Import the pushed GitHub repository in Vercel and configure production environment variables (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SITE_NAME`).
