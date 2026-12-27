-- Run once in Supabase SQL Editor (required for login with crypt() password hashes)

create or replace function public.verify_app_user(p_username text, p_password text)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  u public.app_users%rowtype;
begin
  select * into u from public.app_users where username = p_username;
  if not found then
    return null;
  end if;

  if u.password_hash = crypt(p_password, u.password_hash) then
    return json_build_object('username', u.username, 'role', u.role);
  end if;

  return null;
end;
$$;

-- Service role (used by the Next.js server) can call this function
grant execute on function public.verify_app_user(text, text) to service_role;