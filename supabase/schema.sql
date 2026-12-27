-- My Doc Vault — full schema (new projects)
-- Run in Supabase SQL Editor. Enable extension + tables + seed users (see seed-users.sql).

create extension if not exists pgcrypto;

-- App logins (not Supabase Auth — custom users for this app)
create table if not exists public.app_users (
  username text primary key,
  password_hash text not null,
  role text not null check (role in ('user', 'admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  file_name text not null,
  mime_type text not null,
  size_bytes bigint not null,
  storage_path text not null unique,
  owner_username text not null references public.app_users (username) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists documents_owner_idx on public.documents (owner_username);
create index if not exists documents_created_at_idx on public.documents (created_at desc);

alter table public.documents enable row level security;
alter table public.app_users enable row level security;

-- App uses service_role on the server; no anon policies required for client access.
create policy "deny anon documents"
  on public.documents for all
  using (false);

create policy "deny anon app_users"
  on public.app_users for all
  using (false);

-- Storage: create bucket "documents" as PUBLIC in Dashboard → Storage (name must be documents)

-- Run next: seed-users.sql, then verify-login-function.sql (required for login)