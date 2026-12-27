-- If you already ran the OLD schema (documents without owners), run this once, then seed-users.sql

create extension if not exists pgcrypto;

create table if not exists public.app_users (
  username text primary key,
  password_hash text not null,
  role text not null check (role in ('user', 'admin')),
  created_at timestamptz not null default now()
);

alter table public.documents
  add column if not exists owner_username text;

alter table public.documents
  add column if not exists updated_at timestamptz not null default now();

-- Optional: assign old files to admin before adding NOT NULL (edit if needed)
-- update public.documents set owner_username = 'admin' where owner_username is null;

-- After seeding admin user:
-- alter table public.documents
--   alter column owner_username set not null;
-- alter table public.documents
--   add constraint documents_owner_fkey
--   foreign key (owner_username) references public.app_users (username);