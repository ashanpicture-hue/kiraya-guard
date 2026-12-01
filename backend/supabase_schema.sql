-- Kiraya Guard Supabase Schema (Multi-Tenant Isolated)
-- Run this in the Supabase SQL Editor (https://supabase.com/dashboard -> SQL Editor)

create table if not exists public.cases (
  id text primary key,
  case_id text,
  user_id uuid references auth.users(id) on delete cascade,
  endpoint text not null,
  request jsonb not null default '{}'::jsonb,
  result jsonb not null default '{}'::jsonb,
  image_urls jsonb not null default '[]'::jsonb,
  share_token text,
  title text,
  property_location text,
  google_maps_url text,
  server_timestamp timestamptz not null default now(),
  acknowledged boolean not null default false,
  acknowledged_at timestamptz,
  landlord_note text,
  landlord_note_at timestamptz
);

-- Fast per-tenant ordering for /cases list
create index if not exists idx_cases_user_timestamp
  on public.cases (user_id, server_timestamp desc);

-- Enable Row-Level Security (RLS)
alter table public.cases enable row level security;

-- Drop any permissive policies if re-running
drop policy if exists "Authenticated users can read cases" on public.cases;
drop policy if exists "Authenticated users can insert cases" on public.cases;

-- Strict Multi-Tenant Isolation: users can only access their own rows
create policy "Tenants can select own cases"
  on public.cases
  for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Tenants can insert own cases"
  on public.cases
  for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Tenants can update own cases"
  on public.cases
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Tenants can delete own cases"
  on public.cases
  for delete
  to authenticated
  using (auth.uid() = user_id);
