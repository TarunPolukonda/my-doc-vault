-- Add a new login user (set password in SQL — example password: MyPass5678)

-- insert into public.app_users (username, password_hash, role) values
--   ('user5', crypt('MyPass5678', gen_salt('bf')), 'user');

-- Make someone an admin:
-- update public.app_users set role = 'admin' where username = 'user2';