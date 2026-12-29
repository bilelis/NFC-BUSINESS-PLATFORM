# Deployment Guide — NexTap

Step-by-step instructions to deploy **NexTap** with **Supabase** (Postgres, Auth, Storage) and **Vercel** (Next.js App Router) using a single primary domain (`https://yourbrand.com/[slug]`).

> **Note:** No live credentials are included in this repository, and migrations have not been executed against a live Supabase project automatically.

---

## 1. Create a Supabase Project

1. Sign in at [supabase.com/dashboard](https://supabase.com/dashboard) and click **New project**.
2. Choose your organization, project name (e.g., `nextap-prod`), a strong database password (save it in a password manager), and the region closest to your primary customers.
3. Wait for provisioning to finish, then go to **Project Settings → API** (or **API Keys**) and note:
   - **Project URL** (`NEXT_PUBLIC_SUPABASE_URL`)
   - **Publishable / anon key** (`NEXT_PUBLIC_SUPABASE_ANON_KEY`)
   - **Secret / `service_role` key** (`SUPABASE_SERVICE_ROLE_KEY` — **server-only**, never expose in client code or git)

---

## 2. Run the SQL Migrations & Seed

### Option A: Supabase SQL Editor (Recommended for first setup)

Open **SQL Editor → New query** and run each file **in exact order**:

1. `supabase/migrations/20261229000001_initial_schema.sql`
2. `supabase/migrations/20261229000002_rls_and_security.sql`
3. `supabase/migrations/20261229000003_storage_buckets.sql`
4. `supabase/migrations/20261229000004_phase2_loyalty_prep.sql`
5. `supabase/seed.sql` (inserts default `site_settings` row with `"Contact us"` plan shells)

### Option B: Supabase CLI

If you use the Supabase CLI locally:

```bash
supabase login
supabase link --project-ref <your-project-ref>
supabase db push
```

Verify afterwards in **Table Editor** and **Storage**:
- All 7 MVP tables (plus 3 Phase 2 loyalty tables) exist in `public` with RLS **enabled**.
- Bucket `business-assets` exists under **Storage → Buckets** with **Public** enabled and a 5 MB file limit.
- Function `private.is_super_admin()` exists in schema `private` (not exposed under API schemas).
- Function `public.get_business_slug_status(p_slug text)` exists in `public`.

---

## 3. Create & Promote the First `super_admin` User

The signup trigger always assigns role `'user'` — regular users can never self-promote.

1. In Supabase Dashboard, go to **Authentication → Users → Add user → Create new user**.
2. Enter your admin email and a strong password, and check **Auto Confirm User** (recommended for first admin).
3. In **Authentication → Sign In / Providers**, consider disabling public self-registration (**Allow new users to sign up** = OFF) if only admins should log into `/admin`.
4. Run this query in **SQL Editor** (replace the email with your admin account):

```sql
update public.profiles
set role = 'super_admin'
where email = 'you@yourdomain.com';

-- Verify promotion
select id, email, role, created_at
from public.profiles
where email = 'you@yourdomain.com';
```

Confirm `role` is `'super_admin'`.

---

## 4. Configure Environment Variables

### Local Development (`.env.local`)

Copy `.env.example` to `.env.local` (never commit `.env.local` — it is in `.gitignore`):

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_SITE_NAME=NexTap
```

| Variable | Exposure | Purpose |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | Client & Server | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Client & Server | Public anon/publishable key (protected by RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server only** | Optional privileged server-only operations — **never** prefix with `NEXT_PUBLIC_` |
| `NEXT_PUBLIC_SITE_URL` | Client & Server | Canonical base URL for NFC/QR codes, OpenGraph metadata, and `sitemap.xml` |
| `NEXT_PUBLIC_SITE_NAME` | Client & Server | Display brand name fallback |

> The app builds cleanly (`npm run build`) even when Supabase env vars are missing, making CI smoke builds safe without leaking production secrets.

---

## 5. Connect GitHub Repository

The remote is configured as:

```text
https://github.com/bilelis/NFC-BUSINESS-PLATFORM.git
```

When ready to push from your local machine:

```bash
git status
git push -u origin main
```

---

## 6. Deploy to Vercel (Preview & Production)

1. Go to [vercel.com/new](https://vercel.com/new) and import `bilelis/NFC-BUSINESS-PLATFORM`.
2. Framework preset is automatically detected as **Next.js**.
3. Keep default build settings (`npm run build`, output `.next`).
4. Under **Environment Variables**, add the 5 variables above:
   - Set `NEXT_PUBLIC_SITE_URL` to your **production primary domain** (e.g., `https://yourbrand.com`) for **Production**.
   - For **Preview**, set `NEXT_PUBLIC_SITE_URL` to your staging/preview URL (or omit so it falls back safely).
5. Click **Deploy**.
6. Every pull request/branch push automatically creates a **Preview** deployment; merges to `main` deploy to **Production**.

---

## 7. Single Primary Domain Setup (`yourbrand.com/[slug]`)

NexTap intentionally uses a **single primary domain** with clean path slugs (`https://yourbrand.com/my-cafe`) instead of wildcard subdomains:

- Simpler DNS (only apex/root + optional `www` redirect).
- Zero SSL wildcard setup headaches.
- Shorter, cleaner NFC URLs (fits smaller/cheaper tags like NTAG213 with plenty of room).
- Permanent printed URLs that never break when business details change.

Steps in Vercel:

1. Go to **Project → Settings → Domains**.
2. Add your primary domain (e.g., `yourbrand.com`).
3. Configure the exact DNS records Vercel displays (usually an `A` record for `@` and a `CNAME` for `www` redirecting to the apex domain).
4. Wait for TLS/SSL provisioning to show **Valid Configuration**.
5. Confirm `NEXT_PUBLIC_SITE_URL` matches `https://yourbrand.com` (no trailing slash) and redeploy.
6. In **Supabase → Authentication → URL Configuration**:
   - Set **Site URL** to `https://yourbrand.com`.
   - Add Redirect URLs:
     - `https://yourbrand.com/**`
     - `http://localhost:3000/**` (for local development)
     - Optional preview pattern: `https://*.vercel.app/**` (only if you trust preview branch deployments)

---

## 8. Post-Deployment Verification Checklist

- [ ] `/` landing page loads over HTTPS with no console errors.
- [ ] `/demo/restaurant` (and other demos) render properly.
- [ ] `/admin/login` redirects unauthenticated access from `/admin` cleanly.
- [ ] Signing in as your promoted `super_admin` opens `/admin`.
- [ ] Uploading a business logo succeeds (verifies Storage `SELECT` + `INSERT` + `UPDATE` policies).
- [ ] Creating an active business publishes `https://yourbrand.com/<slug>`.
- [ ] Disabling a business (`is_active = false`) switches `/{slug}` to the unavailable state via `get_business_slug_status`.
- [ ] Submitting the public contact form stores a row in `contact_messages` with `status = 'new'`.
- [ ] `/robots.txt` disallows `/admin` and `/api`, and `/sitemap.xml` includes active business slugs.
- [ ] Run Supabase **Advisors** (Security & Performance) in the dashboard to confirm zero critical warnings.

---

## 9. Free-Tier Quota Limits (Honest Baseline)

Before selling commercial plans on free infrastructure, verify current official limits on [supabase.com/pricing](https://supabase.com/pricing) and [vercel.com/pricing](https://vercel.com/pricing). Typical free-tier constraints include:

### Supabase Free Plan
- **Database size:** Limited storage (historically ~500 MB) — plenty for thousands of business cards, but monitor `page_events` growth over time and archive old rows if needed.
- **File storage:** Limited bucket space (historically ~1 GB) and monthly egress — resize/compress uploaded images before uploading to `business-assets`.
- **Inactivity pausing:** Free projects may **automatically pause** after ~7 days of inactivity, which would break live NFC/QR card scans until manually restored. **Upgrade to a paid plan (Pro) before serving paying customers.**
- **Backups:** Point-in-time recovery and automated daily backups are typically paid-tier features.
- **Auth MAUs:** Limited monthly active users (ample for small admin teams, relevant if adding Phase 2 member logins).

### Vercel Hobby (Free) Plan
- **Commercial use:** Vercel's Hobby plan is restricted to **personal, non-commercial use**. **Upgrade to Vercel Pro before operating as a paid SaaS or client service.**
- **Bandwidth & invocations:** Monthly caps apply to Fast Data Transfer, Function Invocations, and Image Optimization.
- **Rate limiting:** The built-in in-memory rate limiter (`src/lib/rate-limit.ts`) runs per serverless instance, not globally across regions. For high-traffic commercial launches, consider adding an external store (e.g., Upstash Redis) or Vercel Firewall rules.
