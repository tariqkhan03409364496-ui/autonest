-- =============================================================================
-- AutoNest Stage 10: admin tools
-- =============================================================================
-- Run once: Supabase Dashboard -> SQL Editor -> New query -> paste -> Run
--
-- Email addresses live in Supabase's private auth schema. This function lets
-- ADMINS ONLY search users with their email. Everyone else gets an error.
-- =============================================================================

create or replace function public.admin_list_users(
  p_search text default null,
  p_filter text default 'all',   -- all | buyers | sellers | admins | banned | unverified_sellers
  p_limit  int  default 50,
  p_offset int  default 0
)
returns table (
  id uuid,
  email text,
  full_name text,
  role public.user_role,
  is_verified_seller boolean,
  is_banned boolean,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  ads_count bigint,
  total_count bigint
)
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_search text := nullif(btrim(coalesce(p_search, '')), '');
begin
  if not public.is_admin() then
    raise exception 'Admins only.' using errcode = '42501';
  end if;

  return query
  select p.id, u.email::text, p.full_name, p.role, p.is_verified_seller, p.is_banned,
         p.created_at, u.last_sign_in_at,
         (select count(*) from public.cars c where c.seller_id = p.id) as ads_count,
         count(*) over () as total_count
  from public.profiles p
  join auth.users u on u.id = p.id
  where (v_search is null
         or p.full_name ilike '%' || v_search || '%'
         or u.email ilike '%' || v_search || '%')
    and case p_filter
          when 'buyers' then p.role = 'buyer'
          when 'sellers' then p.role = 'seller'
          when 'admins' then p.role = 'admin'
          when 'banned' then p.is_banned
          when 'unverified_sellers' then p.role = 'seller' and not p.is_verified_seller
          else true
        end
  order by p.created_at desc
  limit least(greatest(p_limit, 1), 100)
  offset greatest(p_offset, 0);
end;
$$;

revoke all on function public.admin_list_users(text, text, int, int) from public, anon;
grant execute on function public.admin_list_users(text, text, int, int) to authenticated;

-- An admin must not ban or demote themselves by accident (and lock everyone out).
create or replace function public.profiles_protect_self()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  if new.id = (select auth.uid()) and old.role = 'admin'
     and (new.is_banned or new.role <> 'admin') then
    raise exception 'You cannot ban yourself or remove your own admin role.' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_protect_self on public.profiles;
create trigger profiles_protect_self before update on public.profiles
  for each row execute function public.profiles_protect_self();
