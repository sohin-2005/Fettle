-- ============================================================
-- Fettle — Supabase schema
--
-- Run this in the Supabase dashboard -> SQL Editor -> New query,
-- then run migration-02-health.sql.
--
-- Auth: enable the Email provider (magic links are on by default;
-- Fettle also supports email + password sign-in).
--
-- This script is idempotent — safe to re-run.
-- ============================================================

-- Training sessions -------------------------------------------------------
create table if not exists public.sessions (
  id         text primary key,
  user_id    uuid not null references auth.users (id) on delete cascade,
  ts         timestamptz not null,
  muscles    text[] not null,
  intensity  text not null check (intensity in ('light', 'moderate', 'intense')),
  note       text,
  created_at timestamptz not null default now()
);

create index if not exists sessions_user_ts_idx
  on public.sessions (user_id, ts desc);

alter table public.sessions enable row level security;

-- Every policy is scoped to auth.uid(): a signed-in user can only ever see
-- and touch their own rows. This is what makes shipping the anon key in the
-- browser bundle safe.
drop policy if exists "select own sessions" on public.sessions;
create policy "select own sessions"
  on public.sessions for select
  using (auth.uid() = user_id);

drop policy if exists "insert own sessions" on public.sessions;
create policy "insert own sessions"
  on public.sessions for insert
  with check (auth.uid() = user_id);

drop policy if exists "update own sessions" on public.sessions;
create policy "update own sessions"
  on public.sessions for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "delete own sessions" on public.sessions;
create policy "delete own sessions"
  on public.sessions for delete
  using (auth.uid() = user_id);

-- Per-user settings: custom recovery windows + health profile -------------
create table if not exists public.profiles (
  id                 uuid primary key references auth.users (id) on delete cascade,
  recovery_overrides jsonb not null default '{}'::jsonb,
  health             jsonb not null default '{}'::jsonb,
  updated_at         timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "select own profile" on public.profiles;
create policy "select own profile"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "insert own profile" on public.profiles;
create policy "insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "update own profile" on public.profiles;
create policy "update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- NOTE: run supabase/migration-02-health.sql next for the nutrition catalog
-- (and to add the `health` column if you created `profiles` before v1.3).
