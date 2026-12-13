-- Run this once in Supabase: Dashboard → SQL Editor → New query → paste → Run.
-- It creates the watchlist table and locks it so each person only sees their own rows.

create table if not exists public.watchlist (
  user_id    uuid not null references auth.users (id) on delete cascade default auth.uid(),
  symbol     text not null check (char_length(symbol) between 1 and 20),
  name       text not null default '' check (char_length(name) <= 200),
  created_at timestamptz not null default now(),
  primary key (user_id, symbol)
);

alter table public.watchlist enable row level security;

drop policy if exists "read own watchlist" on public.watchlist;
create policy "read own watchlist" on public.watchlist
  for select using (auth.uid() = user_id);

drop policy if exists "add to own watchlist" on public.watchlist;
create policy "add to own watchlist" on public.watchlist
  for insert with check (auth.uid() = user_id);

drop policy if exists "remove from own watchlist" on public.watchlist;
create policy "remove from own watchlist" on public.watchlist
  for delete using (auth.uid() = user_id);
