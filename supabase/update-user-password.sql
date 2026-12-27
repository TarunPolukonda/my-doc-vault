-- Replace NEW_PASSWORD and USERNAME, run in Supabase SQL Editor
-- Requires verify-login-function.sql (see README)

-- update public.app_users
-- set password_hash = crypt('NEW_PASSWORD', gen_salt('bf'))
-- where username = 'USERNAME';

-- Do NOT store plain text in password_hash — only crypt() or bcrypt hashes.

-- Examples:
-- update public.app_users set password_hash = crypt('MySecret99', gen_salt('bf')) where username = 'user1';
-- update public.app_users set password_hash = crypt('AdminPass!', gen_salt('bf')) where username = 'admin';