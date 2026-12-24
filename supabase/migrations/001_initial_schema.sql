-- ============================================================================
-- DompetKu — Initial Database Schema Migration
-- ============================================================================
-- Jalankan migrasi ini di Supabase SQL Editor atau via Supabase CLI / MCP.
-- Mencakup:
--   1. Tabel: profiles, wallets, categories, recurring_schedules, transactions, budgets
--   2. Index performa untuk query per user, tanggal, bulan, dan jatuh tempo
--   3. Trigger updated_at, auto-create profile saat signup, dan sinkronisasi saldo dompet
--   4. Row Level Security (RLS) ketat per user di seluruh tabel
-- ============================================================================

-- Pastikan ekstensi pgcrypto tersedia untuk gen_random_uuid()
create extension if not exists pgcrypto;

-- ============================================================================
-- 1. TABLES
-- ============================================================================

-- 1.1 Profiles (status onboarding & info dasar pengguna dari Supabase Auth)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  avatar_url text,
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 1.2 Wallets (Dompet: Tunai, Bank, E-Wallet)
create table if not exists public.wallets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  type text not null check (type in ('cash', 'bank', 'ewallet')),
  balance bigint not null default 0,
  color text not null default '#39684C',
  icon text not null default 'wallet',
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 1.3 Categories (Kategori Pemasukan & Pengeluaran)
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  type text not null check (type in ('income', 'expense')),
  color text not null default '#B4432C',
  icon text not null default 'tag',
  is_default boolean not null default false,
  is_archived boolean not null default false,
  created_at timestamptz not null default now()
);

-- 1.4 Recurring Schedules (Jadwal Transaksi Berulang / Pengingat)
create table if not exists public.recurring_schedules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  type text not null check (type in ('income', 'expense')),
  amount bigint not null check (amount > 0),
  wallet_id uuid not null references public.wallets (id) on delete restrict,
  category_id uuid not null references public.categories (id) on delete restrict,
  frequency text not null check (frequency in ('daily', 'weekly', 'monthly', 'yearly')),
  next_due_date date not null,
  note text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 1.5 Transactions (Pemasukan, Pengeluaran, dan Transfer Antar Dompet)
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  type text not null check (type in ('income', 'expense', 'transfer')),
  amount bigint not null check (amount > 0),
  wallet_id uuid not null references public.wallets (id) on delete restrict,
  to_wallet_id uuid references public.wallets (id) on delete restrict,
  category_id uuid references public.categories (id) on delete restrict,
  date date not null default current_date,
  note text,
  recurring_id uuid references public.recurring_schedules (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint transactions_type_integrity check (
    (
      type = 'transfer'
      and to_wallet_id is not null
      and to_wallet_id <> wallet_id
      and category_id is null
    )
    or (
      type in ('income', 'expense')
      and to_wallet_id is null
      and category_id is not null
    )
  )
);

-- 1.6 Budgets (Anggaran Bulanan per Kategori Pengeluaran)
create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  category_id uuid not null references public.categories (id) on delete restrict,
  month text not null check (month ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  amount bigint not null check (amount > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint budgets_user_category_month_unique unique (user_id, category_id, month)
);

-- ============================================================================
-- 2. INDEXES
-- ============================================================================

-- Wallets
create index if not exists idx_wallets_user_id
  on public.wallets (user_id);

create index if not exists idx_wallets_user_active
  on public.wallets (user_id, is_archived);

-- Categories
create index if not exists idx_categories_user_id
  on public.categories (user_id);

create index if not exists idx_categories_user_type
  on public.categories (user_id, type, is_archived);

-- Transactions
create index if not exists idx_transactions_user_id
  on public.transactions (user_id);

create index if not exists idx_transactions_user_date
  on public.transactions (user_id, date desc);

create index if not exists idx_transactions_wallet_id
  on public.transactions (wallet_id);

create index if not exists idx_transactions_to_wallet_id
  on public.transactions (to_wallet_id)
  where to_wallet_id is not null;

create index if not exists idx_transactions_category_id
  on public.transactions (category_id)
  where category_id is not null;

-- Budgets
create index if not exists idx_budgets_user_id
  on public.budgets (user_id);

create index if not exists idx_budgets_user_month
  on public.budgets (user_id, month);

-- Recurring Schedules
create index if not exists idx_recurring_schedules_user_id
  on public.recurring_schedules (user_id);

create index if not exists idx_recurring_schedules_user_due
  on public.recurring_schedules (user_id, next_due_date)
  where is_active = true;

-- ============================================================================
-- 3. FUNCTIONS & TRIGGERS
-- ============================================================================

-- 3.1 Auto-update updated_at timestamp
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_wallets_updated_at on public.wallets;
create trigger trg_wallets_updated_at
  before update on public.wallets
  for each row execute function public.set_updated_at();

drop trigger if exists trg_transactions_updated_at on public.transactions;
create trigger trg_transactions_updated_at
  before update on public.transactions
  for each row execute function public.set_updated_at();

drop trigger if exists trg_budgets_updated_at on public.budgets;
create trigger trg_budgets_updated_at
  before update on public.budgets
  for each row execute function public.set_updated_at();

drop trigger if exists trg_recurring_schedules_updated_at on public.recurring_schedules;
create trigger trg_recurring_schedules_updated_at
  before update on public.recurring_schedules
  for each row execute function public.set_updated_at();

-- 3.2 Auto-create profile row saat user baru mendaftar via Supabase Auth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture')
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 3.3 Sinkronisasi saldo wallets secara atomik saat INSERT / UPDATE / DELETE transactions
create or replace function public.sync_wallet_balance()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Revert efek transaksi lama (pada DELETE atau UPDATE)
  if tg_op in ('DELETE', 'UPDATE') then
    if tg_op = 'UPDATE'
      and old.type is not distinct from new.type
      and old.amount is not distinct from new.amount
      and old.wallet_id is not distinct from new.wallet_id
      and old.to_wallet_id is not distinct from new.to_wallet_id
    then
      return new;
    end if;

    if old.type = 'income' then
      update public.wallets
      set balance = balance - old.amount
      where id = old.wallet_id and user_id = old.user_id;
    elsif old.type = 'expense' then
      update public.wallets
      set balance = balance + old.amount
      where id = old.wallet_id and user_id = old.user_id;
    elsif old.type = 'transfer' then
      update public.wallets
      set balance = balance + old.amount
      where id = old.wallet_id and user_id = old.user_id;

      if old.to_wallet_id is not null then
        update public.wallets
        set balance = balance - old.amount
        where id = old.to_wallet_id and user_id = old.user_id;
      end if;
    end if;
  end if;

  -- Terapkan efek transaksi baru (pada INSERT atau UPDATE)
  if tg_op in ('INSERT', 'UPDATE') then
    if new.type = 'income' then
      update public.wallets
      set balance = balance + new.amount
      where id = new.wallet_id and user_id = new.user_id;
    elsif new.type = 'expense' then
      update public.wallets
      set balance = balance - new.amount
      where id = new.wallet_id and user_id = new.user_id;
    elsif new.type = 'transfer' then
      update public.wallets
      set balance = balance - new.amount
      where id = new.wallet_id and user_id = new.user_id;

      if new.to_wallet_id is not null then
        update public.wallets
        set balance = balance + new.amount
        where id = new.to_wallet_id and user_id = new.user_id;
      end if;
    end if;

    return new;
  end if;

  return old;
end;
$$;

drop trigger if exists trg_transactions_sync_wallet_balance on public.transactions;
create trigger trg_transactions_sync_wallet_balance
  after insert or update or delete on public.transactions
  for each row execute function public.sync_wallet_balance();

-- Cabut izin EXECUTE langsung pada trigger functions SECURITY DEFINER dari role publik
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.sync_wallet_balance() from public, anon, authenticated;

-- ============================================================================
-- 4. ROW LEVEL SECURITY (RLS)
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.wallets enable row level security;
alter table public.categories enable row level security;
alter table public.recurring_schedules enable row level security;
alter table public.transactions enable row level security;
alter table public.budgets enable row level security;

-- Profiles policies
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  using ((select auth.uid()) = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  with check ((select auth.uid()) = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists "profiles_delete_own" on public.profiles;
create policy "profiles_delete_own"
  on public.profiles for delete
  using ((select auth.uid()) = id);

-- Wallets policies
drop policy if exists "wallets_select_own" on public.wallets;
create policy "wallets_select_own"
  on public.wallets for select
  using ((select auth.uid()) = user_id);

drop policy if exists "wallets_insert_own" on public.wallets;
create policy "wallets_insert_own"
  on public.wallets for insert
  with check ((select auth.uid()) = user_id);

drop policy if exists "wallets_update_own" on public.wallets;
create policy "wallets_update_own"
  on public.wallets for update
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "wallets_delete_own" on public.wallets;
create policy "wallets_delete_own"
  on public.wallets for delete
  using ((select auth.uid()) = user_id);

-- Categories policies
drop policy if exists "categories_select_own" on public.categories;
create policy "categories_select_own"
  on public.categories for select
  using ((select auth.uid()) = user_id);

drop policy if exists "categories_insert_own" on public.categories;
create policy "categories_insert_own"
  on public.categories for insert
  with check ((select auth.uid()) = user_id);

drop policy if exists "categories_update_own" on public.categories;
create policy "categories_update_own"
  on public.categories for update
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "categories_delete_own" on public.categories;
create policy "categories_delete_own"
  on public.categories for delete
  using ((select auth.uid()) = user_id);

-- Recurring Schedules policies
drop policy if exists "recurring_schedules_select_own" on public.recurring_schedules;
create policy "recurring_schedules_select_own"
  on public.recurring_schedules for select
  using ((select auth.uid()) = user_id);

drop policy if exists "recurring_schedules_insert_own" on public.recurring_schedules;
create policy "recurring_schedules_insert_own"
  on public.recurring_schedules for insert
  with check ((select auth.uid()) = user_id);

drop policy if exists "recurring_schedules_update_own" on public.recurring_schedules;
create policy "recurring_schedules_update_own"
  on public.recurring_schedules for update
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "recurring_schedules_delete_own" on public.recurring_schedules;
create policy "recurring_schedules_delete_own"
  on public.recurring_schedules for delete
  using ((select auth.uid()) = user_id);

-- Transactions policies
drop policy if exists "transactions_select_own" on public.transactions;
create policy "transactions_select_own"
  on public.transactions for select
  using ((select auth.uid()) = user_id);

drop policy if exists "transactions_insert_own" on public.transactions;
create policy "transactions_insert_own"
  on public.transactions for insert
  with check ((select auth.uid()) = user_id);

drop policy if exists "transactions_update_own" on public.transactions;
create policy "transactions_update_own"
  on public.transactions for update
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "transactions_delete_own" on public.transactions;
create policy "transactions_delete_own"
  on public.transactions for delete
  using ((select auth.uid()) = user_id);

-- Budgets policies
drop policy if exists "budgets_select_own" on public.budgets;
create policy "budgets_select_own"
  on public.budgets for select
  using ((select auth.uid()) = user_id);

drop policy if exists "budgets_insert_own" on public.budgets;
create policy "budgets_insert_own"
  on public.budgets for insert
  with check ((select auth.uid()) = user_id);

drop policy if exists "budgets_update_own" on public.budgets;
create policy "budgets_update_own"
  on public.budgets for update
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "budgets_delete_own" on public.budgets;
create policy "budgets_delete_own"
  on public.budgets for delete
  using ((select auth.uid()) = user_id);
