-- Reset ALL app_users passwords to 1234 (run after verify-login-function.sql)
-- Use when login fails after changing usernames or corrupt hashes.

update public.app_users
set password_hash = crypt('1234', gen_salt('bf'));