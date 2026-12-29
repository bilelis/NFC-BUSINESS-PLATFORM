# NexTap — NFC & QR Digital Business Card SaaS MVP

**NexTap** is a commercial-ready, mobile-first NFC & QR Digital Business Card platform built with **Next.js 15 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS**, and **Supabase**.

It lets an operator manage custom branded digital business cards at `yourbrand.com/[slug]` from a protected `/admin` workspace—complete with NFC/QR provisioning metadata, high-resolution QR exports, custom templates, and privacy-first analytics.

---

## Key Capabilities

- **Public Marketing Landing Page (`/`)**: Modern showcase with interactive live previews, feature overview, configurable plan shells (`"Contact us"` by default), FAQ, and inquiry form backed by `contact_messages`.
- **Interactive Demo Cards (`/demo/*`)**: Prebuilt realistic showcases (`restaurant`, `boutique`, `barbershop`, `beauty-salon`) sharing the same renderer as live customer pages.
- **Dynamic Business Card Pages (`/[slug]`)**: Fast, mobile-first branded pages with custom colors, typography, button styles, logo/cover imagery, templates, ordered links (`WhatsApp`, `Google Reviews`, `Instagram`, `Facebook`, `TikTok`, `Website`, `LinkedIn`, `YouTube`, `Google Maps`, custom), and graceful inactive-card handling.
- **Protected Admin Dashboard (`/admin`)**: Authenticated `super_admin` workspace for managing businesses, links, branding, Storage assets, NFC/QR card status, contact inquiries, site settings, and privacy-first analytics.
- **Privacy-First Analytics**: Tracks `page_view`, `qr_scan`, `nfc_tap`, and `link_click` events with **zero visitor PII** (no IP addresses, user agents, emails, or device IDs stored in `page_events`).
- **Permanent NFC & QR URLs**: Physical cards store only `https://yourbrand.com/[slug]`, so links, colors, logos, and status can be updated anytime without rewriting NFC chips.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| Framework | Next.js 15 (App Router, Turbopack dev) |
| UI & Styling | React 19, TypeScript, Tailwind CSS, shadcn/ui, Lucide Icons, Framer Motion |
| Charts & Forms | Recharts, React Hook Form, Zod |
| Backend / Data | Supabase (PostgreSQL, Auth, Row Level Security, Storage) |
| QR Generation | `qrcode` (PNG buffer, Data URL, SVG) |
| Hosting | Vercel (single primary domain) |
| Testing | Vitest |

---

## Architecture Overview

```text
Visitor taps NFC / scans QR / opens link
          │
          ▼
  https://yourbrand.com/[slug]   (Next.js App Router)
          │
          ├── Public read via Supabase RLS (active businesses & enabled links only)
          ├── Inactive slug check via narrow RPC `public.get_business_slug_status()`
          └── Privacy-first event insert into `public.page_events` (no visitor PII)

Operator (super_admin)
          │
          ▼
  https://yourbrand.com/admin    (Middleware + Server `requireSuperAdmin()` guard)
          │
          ├── Auth verified via `auth.getUser()` + `public.profiles.role === 'super_admin'`
          ├── Media uploaded to Supabase Storage bucket `business-assets`
          └── Full CRUD governed by RLS helper `private.is_super_admin()`
```

### Repository Structure

```text
.
├── docs/
│   ├── DATABASE.md           # ERD, table dictionary, RLS matrix, Storage & security notes
│   ├── DEPLOYMENT.md         # Supabase + Vercel deployment & domain setup guide
│   └── NFC_WORKFLOW.md       # External NFC app writing, locking & QR fallback guide
├── supabase/
│   ├── migrations/
│   │   ├── 20261229000001_initial_schema.sql
│   │   ├── 20261229000002_rls_and_security.sql
│   │   ├── 20261229000003_storage_buckets.sql
│   │   └── 20261229000004_phase2_loyalty_prep.sql
│   └── seed.sql              # Idempotent default site_settings (no fake prices)
├── src/
│   ├── app/                  # App Router pages, layouts, API routes, robots, sitemap
│   ├── components/           # UI primitives, marketing, business-page & admin components
│   ├── lib/                  # Supabase clients, env, QR, rate limiter, validations, demo data
│   └── types/                # Database & shared domain TypeScript types
├── .env.example              # Environment variable template (placeholders only)
└── package.json
```

---

## Local Setup

### 1. Prerequisites

- Node.js 20+ (LTS recommended)
- npm 10+
- A Supabase project (optional for UI/build smoke checks; required for Auth, CRUD, Storage, and live cards)

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Copy `.env.example` to `.env.local` and fill in your Supabase project details:

```bash
cp .env.example .env.local
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env.local
```

| Variable | Scope | Description |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Supabase anon/publishable key (protected by RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server only** | Optional privileged key — never expose to client code or commit |
| `NEXT_PUBLIC_SITE_URL` | Public | Canonical site URL (e.g. `http://localhost:3000` or `https://yourbrand.com`) |
| `NEXT_PUBLIC_SITE_NAME` | Public | Brand name fallback (default `NexTap`) |

> The project builds safely (`npm run build`) even when Supabase environment variables are not set.

### 4. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## NPM Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start Next.js development server with Turbopack |
| `npm run build` | Build production bundle |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint across the repository |
| `npm run typecheck` | Run TypeScript type check (`tsc --noEmit`) |
| `npm test` | Run Vitest unit tests (`vitest run`) |

---

## Supabase Setup

Full details, ERD, and RLS matrix are in [`docs/DATABASE.md`](docs/DATABASE.md).

1. Create a new Supabase project at [supabase.com/dashboard](https://supabase.com/dashboard).
2. Run the SQL migrations in order via the **SQL Editor** (or `supabase db push`):
   - `20261229000001_initial_schema.sql`
   - `20261229000002_rls_and_security.sql`
   - `20261229000003_storage_buckets.sql`
   - `20261229000004_phase2_loyalty_prep.sql`
3. Run `supabase/seed.sql` to create the default `site_settings` row (`id = 1`).
4. Create your admin user in **Authentication → Users**, then promote them in the SQL Editor:

```sql
update public.profiles
set role = 'super_admin'
where email = 'you@yourdomain.com';
```

---

## NFC & QR Workflow

Physical NFC tags and printed QR codes point to a permanent URL (`https://yourbrand.com/[slug]`). Write tags with **NFC Tools** or **NXP TagWriter**, test on both iOS and Android, and lock shipped cards read-only.

See the complete guide in [`docs/NFC_WORKFLOW.md`](docs/NFC_WORKFLOW.md).

---

## Deployment

Deploy to **Vercel** connected to your GitHub repository with a single primary domain (`yourbrand.com/[slug]`).

See step-by-step instructions, Auth redirect URLs, post-deploy verification, and free-tier quota caveats in [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

---

## Security Checklist

- [x] **RLS enabled on every `public` table** (7 MVP tables + 3 Phase 2 loyalty tables).
- [x] **Unexposed `private` schema** houses `SECURITY DEFINER` helper `private.is_super_admin()` with `SET search_path = ''`.
- [x] **No `user_metadata` authorization** — roles are verified solely against `public.profiles.role`.
- [x] **Hardened Storage policies** — `business-assets` enforces `SELECT` + `INSERT` + `UPDATE` + `DELETE` for `super_admin` (supporting upsert) and public `SELECT` only.
- [x] **Narrow public RPC** — `public.get_business_slug_status()` returns strictly `'active' | 'inactive' | 'not_found'`.
- [x] **Safe URL checks** — Database constraints and Zod schemas block `javascript:`, `data:`, `vbscript:`, and protocol-relative image URLs.
- [x] **Zero visitor PII** — `page_events` stores no IP addresses, user agents, emails, or device identifiers.
- [x] **Server-only secrets** — `SUPABASE_SERVICE_ROLE_KEY` is never exposed to browser bundles, and `.env.local` is gitignored.
- [ ] **Production reminder:** Verify SVG upload handling (admin-only uploads recommended), disable unwanted public Auth signups, and run Supabase Security Advisors after applying migrations.

---

## Known MVP Limitations

- **In-memory rate limiting:** `src/lib/rate-limit.ts` maintains state per server instance; for high-scale multi-region deployments, back it with Redis/Upstash or edge firewall rules.
- **Admin-managed model:** MVP provides a single `super_admin` operator dashboard rather than self-serve client tenant portals or automated Stripe billing.
- **Free-tier operational limits:** Supabase free projects may pause after inactivity, and Vercel Hobby is for non-commercial use. Upgrade before serving paying customers (see [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md)).
- **SQL migrations not pre-executed:** Database migrations and seed data are ready to apply in your Supabase project; no live credentials are stored in the repo.
- **SVG uploads:** `business-assets` allows `image/svg+xml` strictly for `super_admin` operators; sanitize or prefer PNG/WebP for untrusted artwork.

---

## Phase 2 Roadmap

- **Self-serve client portal** for business owners to edit their own card, links, and view analytics (role-scoped RLS).
- **Repeat-visit digital loyalty cards** (`loyalty_programs`, `loyalty_members`, `loyalty_transactions` schema already prepared in migration `000004`).
  - **Compliance principle:** Loyalty programs are strictly separate from Google Reviews and will **never** gate, solicit, or reward positive reviews or review submissions.
- **Automated billing & subscription lifecycle** with grace periods and automated card pausing.
- **Distributed rate limiting** and automated analytics retention/rollups for high-volume `page_events`.
- **Bulk NFC/QR batch export** (print-ready PDF/SVG sheets) and multi-language card interfaces.

---

## License

Private / Proprietary — © NexTap. Update this section with your chosen commercial license before external distribution.
