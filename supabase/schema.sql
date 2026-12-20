-- health notes: one row per user that holds the whole app state as JSON.
-- Paste this into Supabase → SQL Editor → New query → Run. Safe to run again.

create table if not exists public.user_data (
  user_id    uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  data       jsonb not null,
  updated_at timestamptz not null default now(),
  -- Stop any one account from filling the database: about 200 KB is years of workouts.
  constraint user_data_size check (octet_length(data::text) <= 200000)
);

-- Row Level Security: without this, anyone holding the public key could read every row.
alter table public.user_data enable row level security;

-- Logged-out visitors get nothing; signed-in users get only the policies below.
revoke all on public.user_data from anon;
grant select, insert, update, delete on public.user_data to authenticated;

drop policy if exists "read own row"   on public.user_data;
drop policy if exists "insert own row" on public.user_data;
drop policy if exists "update own row" on public.user_data;
drop policy if exists "delete own row" on public.user_data;

create policy "read own row" on public.user_data
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "insert own row" on public.user_data
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "update own row" on public.user_data
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "delete own row" on public.user_data
  for delete to authenticated using ((select auth.uid()) = user_id);
