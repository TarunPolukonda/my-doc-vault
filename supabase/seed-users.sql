-- Default users (password for ALL accounts below: 1234)
-- Run AFTER schema.sql in Supabase SQL Editor.
-- Change passwords later with supabase/update-user-password.sql (see README).

insert into public.app_users (username, password_hash, role) values
  ('user1', crypt('1234', gen_salt('bf')), 'user'),
  ('user2', crypt('1234', gen_salt('bf')), 'user'),
  ('user3', crypt('1234', gen_salt('bf')), 'user'),
  ('user4', crypt('1234', gen_salt('bf')), 'user'),
  ('admin', crypt('1234', gen_salt('bf')), 'admin')
on conflict (username) do nothing;