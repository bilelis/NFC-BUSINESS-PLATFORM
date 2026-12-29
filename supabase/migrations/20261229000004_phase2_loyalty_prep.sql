-- =============================================================================
-- NexTap - Phase 2 Loyalty Schema Preparation (NOT active in MVP UI)
-- Migration: 20261229000004_phase2_loyalty_prep.sql
--
-- IMPORTANT COMPLIANCE NOTICE:
--   These loyalty tables are strictly separated from Google Reviews, ratings,
--   and `public.page_events`. Loyalty stamps, points, and rewards must NEVER be
--   tied to, conditioned on, or awarded for positive Google Reviews, review
--   sentiment, or review submissions. Rewarding or gating reviews violates
--   Google Maps User Contributed Content policies and consumer protection laws.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. public.loyalty_programs
--    Optional repeat-visit loyalty card program configured per business.
-- -----------------------------------------------------------------------------
create table if not exists public.loyalty_programs (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null
    constraint loyalty_programs_business_id_key unique
    references public.businesses(id) on delete cascade,
  program_name text not null
    constraint loyalty_programs_name_check check (char_length(btrim(program_name)) between 1 and 120),
  stamps_required integer not null default 10
    constraint loyalty_programs_stamps_required_check check (stamps_required between 1 and 100),
  reward_description text not null
    constraint loyalty_programs_reward_check check (char_length(btrim(reward_description)) between 1 and 240),
  terms text,
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.loyalty_programs is
  'Phase 2 repeat-visit loyalty configuration. Strictly independent from Google Reviews; never reward positive reviews.';

drop trigger if exists trg_loyalty_programs_updated_at on public.loyalty_programs;
create trigger trg_loyalty_programs_updated_at
  before update on public.loyalty_programs
  for each row execute function private.set_updated_at();

-- -----------------------------------------------------------------------------
-- 2. public.loyalty_members
--    Opted-in members enrolled in a business loyalty program.
-- -----------------------------------------------------------------------------
create table if not exists public.loyalty_members (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.loyalty_programs(id) on delete cascade,
  member_code text not null
    constraint loyalty_members_code_key unique
    constraint loyalty_members_code_check check (char_length(btrim(member_code)) between 4 and 64),
  display_name text
    constraint loyalty_members_display_name_check check (display_name is null or char_length(display_name) <= 100),
  contact_ref text
    constraint loyalty_members_contact_ref_check check (contact_ref is null or char_length(contact_ref) <= 254),
  stamps_balance integer not null default 0
    constraint loyalty_members_balance_non_negative check (stamps_balance >= 0),
  rewards_redeemed integer not null default 0
    constraint loyalty_members_redeemed_non_negative check (rewards_redeemed >= 0),
  consent_given_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.loyalty_members is
  'Phase 2 opted-in loyalty members. Strictly separated from Google Reviews and anonymous page_events.';

drop trigger if exists trg_loyalty_members_updated_at on public.loyalty_members;
create trigger trg_loyalty_members_updated_at
  before update on public.loyalty_members
  for each row execute function private.set_updated_at();

-- -----------------------------------------------------------------------------
-- 3. public.loyalty_transactions
--    Auditable stamp/reward ledger for repeat-visit loyalty only.
-- -----------------------------------------------------------------------------
create table if not exists public.loyalty_transactions (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.loyalty_members(id) on delete cascade,
  program_id uuid not null references public.loyalty_programs(id) on delete cascade,
  transaction_type text not null
    constraint loyalty_transactions_type_check check (
      transaction_type in ('stamp_earned', 'reward_redeemed', 'manual_adjustment')
    ),
  points_delta integer not null
    constraint loyalty_transactions_delta_non_zero check (points_delta <> 0),
  note text
    constraint loyalty_transactions_note_check check (note is null or char_length(note) <= 300),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

comment on table public.loyalty_transactions is
  'Phase 2 append-oriented loyalty ledger for in-store visits/redemptions only. Never award stamps or points for Google Reviews.';

-- -----------------------------------------------------------------------------
-- Indexes
-- -----------------------------------------------------------------------------
-- Note: loyalty_programs(business_id) is indexed by UNIQUE constraint.
-- Note: loyalty_members(member_code) is indexed by UNIQUE constraint.
create index if not exists idx_loyalty_members_program_id
  on public.loyalty_members (program_id);

create index if not exists idx_loyalty_transactions_member_created
  on public.loyalty_transactions (member_id, created_at desc);

create index if not exists idx_loyalty_transactions_program_created
  on public.loyalty_transactions (program_id, created_at desc);

-- -----------------------------------------------------------------------------
-- Row Level Security (super_admin only until Phase 2 member flows are built)
-- -----------------------------------------------------------------------------
alter table public.loyalty_programs enable row level security;
alter table public.loyalty_members enable row level security;
alter table public.loyalty_transactions enable row level security;

revoke all on table public.loyalty_programs from anon;
revoke all on table public.loyalty_members from anon;
revoke all on table public.loyalty_transactions from anon;

-- loyalty_programs policies
drop policy if exists loyalty_programs_select_super_admin on public.loyalty_programs;
create policy loyalty_programs_select_super_admin
  on public.loyalty_programs for select to authenticated
  using (private.is_super_admin());

drop policy if exists loyalty_programs_insert_super_admin on public.loyalty_programs;
create policy loyalty_programs_insert_super_admin
  on public.loyalty_programs for insert to authenticated
  with check (private.is_super_admin());

drop policy if exists loyalty_programs_update_super_admin on public.loyalty_programs;
create policy loyalty_programs_update_super_admin
  on public.loyalty_programs for update to authenticated
  using (private.is_super_admin())
  with check (private.is_super_admin());

drop policy if exists loyalty_programs_delete_super_admin on public.loyalty_programs;
create policy loyalty_programs_delete_super_admin
  on public.loyalty_programs for delete to authenticated
  using (private.is_super_admin());

-- loyalty_members policies
drop policy if exists loyalty_members_select_super_admin on public.loyalty_members;
create policy loyalty_members_select_super_admin
  on public.loyalty_members for select to authenticated
  using (private.is_super_admin());

drop policy if exists loyalty_members_insert_super_admin on public.loyalty_members;
create policy loyalty_members_insert_super_admin
  on public.loyalty_members for insert to authenticated
  with check (private.is_super_admin());

drop policy if exists loyalty_members_update_super_admin on public.loyalty_members;
create policy loyalty_members_update_super_admin
  on public.loyalty_members for update to authenticated
  using (private.is_super_admin())
  with check (private.is_super_admin());

drop policy if exists loyalty_members_delete_super_admin on public.loyalty_members;
create policy loyalty_members_delete_super_admin
  on public.loyalty_members for delete to authenticated
  using (private.is_super_admin());

-- loyalty_transactions policies
drop policy if exists loyalty_transactions_select_super_admin on public.loyalty_transactions;
create policy loyalty_transactions_select_super_admin
  on public.loyalty_transactions for select to authenticated
  using (private.is_super_admin());

drop policy if exists loyalty_transactions_insert_super_admin on public.loyalty_transactions;
create policy loyalty_transactions_insert_super_admin
  on public.loyalty_transactions for insert to authenticated
  with check (private.is_super_admin());

drop policy if exists loyalty_transactions_update_super_admin on public.loyalty_transactions;
create policy loyalty_transactions_update_super_admin
  on public.loyalty_transactions for update to authenticated
  using (private.is_super_admin())
  with check (private.is_super_admin());

drop policy if exists loyalty_transactions_delete_super_admin on public.loyalty_transactions;
create policy loyalty_transactions_delete_super_admin
  on public.loyalty_transactions for delete to authenticated
  using (private.is_super_admin());
