-- Kiraya Guard Supabase Schema (Multi-Tenant Isolated & Idempotent)
-- Safe to run repeatedly in the Supabase SQL Editor (https://supabase.com/dashboard -> SQL Editor)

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
  updated_at timestamptz not null default now(),
  acknowledged boolean not null default false,
  acknowledged_at timestamptz,
  landlord_note text,
  landlord_note_at timestamptz
);

-- Idempotent column migrations for existing installations
alter table public.cases add column if not exists case_id text;
alter table public.cases add column if not exists user_id uuid references auth.users(id) on delete cascade;
alter table public.cases add column if not exists endpoint text;
alter table public.cases add column if not exists request jsonb not null default '{}'::jsonb;
alter table public.cases add column if not exists result jsonb not null default '{}'::jsonb;
alter table public.cases add column if not exists image_urls jsonb not null default '[]'::jsonb;
alter table public.cases add column if not exists share_token text;
alter table public.cases add column if not exists title text;
alter table public.cases add column if not exists property_location text;
alter table public.cases add column if not exists google_maps_url text;
alter table public.cases add column if not exists server_timestamp timestamptz not null default now();
alter table public.cases add column if not exists updated_at timestamptz not null default now();
alter table public.cases add column if not exists acknowledged boolean not null default false;
alter table public.cases add column if not exists acknowledged_at timestamptz;
alter table public.cases add column if not exists landlord_note text;
alter table public.cases add column if not exists landlord_note_at timestamptz;

-- Indexes for fast per-tenant listing, workflow filtering, and share-token lookups
create index if not exists idx_cases_user_timestamp
  on public.cases (user_id, server_timestamp desc);

create index if not exists idx_cases_user_endpoint
  on public.cases (user_id, endpoint, server_timestamp desc);

create index if not exists idx_cases_share_token
  on public.cases (id, share_token)
  where share_token is not null;

-- Auto-update updated_at on row modifications (metadata edits, landlord acks)
create or replace function public.set_cases_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_cases_updated_at on public.cases;
create trigger trg_cases_updated_at
  before update on public.cases
  for each row
  execute function public.set_cases_updated_at();

-- Enable Row-Level Security (RLS)
alter table public.cases enable row level security;

-- Drop existing policies cleanly so re-running is idempotent
drop policy if exists "Authenticated users can read cases" on public.cases;
drop policy if exists "Authenticated users can insert cases" on public.cases;
drop policy if exists "Tenants can select own cases" on public.cases;
drop policy if exists "Tenants can insert own cases" on public.cases;
drop policy if exists "Tenants can update own cases" on public.cases;
drop policy if exists "Tenants can delete own cases" on public.cases;

-- Strict Multi-Tenant Isolation: authenticated users can only access their own rows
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

-- Scoped read helper for landlord acknowledgment links (by exact case id + share_token)
create or replace function public.get_shared_case(p_case_id text, p_token text)
returns setof public.cases
language sql
security definer
set search_path = public
as $$
  select *
  from public.cases
  where id = p_case_id
    and share_token is not null
    and share_token = p_token
  limit 1;
$$;

revoke all on function public.get_shared_case(text, text) from public;
grant execute on function public.get_shared_case(text, text) to anon, authenticated;
