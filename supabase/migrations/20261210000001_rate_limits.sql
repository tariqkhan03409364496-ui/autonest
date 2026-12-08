-- =============================================================================
-- AutoNest Stage 11: rate limits (stop bots and spam)
-- =============================================================================
-- Run once: Supabase Dashboard -> SQL Editor -> New query -> paste -> Run
--
-- 1. A counter the WEBSITE SERVER uses to limit logins, sign-ups, contact
--    messages and payments per visitor. Only the server (secret key) can use it.
-- 2. A database rule that stops anyone sending more than 20 chat messages a
--    minute, even if they call the database directly.
-- =============================================================================

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.rate_limits (
  key           text primary key check (char_length(key) <= 200),
  window_start  timestamptz not null default now(),
  hits          integer not null default 0
);

-- Returns true if the action is allowed, false if the limit is reached.
create or replace function public.hit_rate_limit(p_key text, p_limit int, p_window_seconds int)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  v_hits integer;
begin
  insert into private.rate_limits as r (key, window_start, hits)
  values (left(p_key, 200), now(), 1)
  on conflict (key) do update
    set hits = case when r.window_start < now() - make_interval(secs => p_window_seconds) then 1 else r.hits + 1 end,
        window_start = case when r.window_start < now() - make_interval(secs => p_window_seconds) then now() else r.window_start end
  returning hits into v_hits;

  -- Tidy up old counters now and then.
  if random() < 0.01 then
    delete from private.rate_limits where window_start < now() - interval '1 day';
  end if;

  return v_hits <= p_limit;
end;
$$;

revoke all on function public.hit_rate_limit(text, int, int) from public, anon, authenticated;
grant execute on function public.hit_rate_limit(text, int, int) to service_role;

-- Chat flood protection, enforced by the database itself.
create or replace function public.messages_flood_guard()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if (select count(*) from public.messages
      where sender_id = new.sender_id and created_at > now() - interval '1 minute') >= 20 then
    raise exception 'You are sending messages too quickly. Please wait a minute.' using errcode = 'P0429';
  end if;
  return new;
end;
$$;

create index if not exists messages_sender_time_idx on public.messages (sender_id, created_at desc);

drop trigger if exists messages_flood_guard on public.messages;
create trigger messages_flood_guard before insert on public.messages
  for each row execute function public.messages_flood_guard();

-- Same counter, but returns how many SECONDS the visitor must wait
-- (0 = allowed), so the website can show a countdown.
create or replace function public.rate_limit_hit(p_key text, p_limit int, p_window_seconds int)
returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  v_hits integer;
  v_start timestamptz;
begin
  insert into private.rate_limits as r (key, window_start, hits)
  values (left(p_key, 200), now(), 1)
  on conflict (key) do update
    set hits = case when r.window_start < now() - make_interval(secs => p_window_seconds) then 1 else r.hits + 1 end,
        window_start = case when r.window_start < now() - make_interval(secs => p_window_seconds) then now() else r.window_start end
  returning hits, window_start into v_hits, v_start;

  if random() < 0.01 then
    delete from private.rate_limits where window_start < now() - interval '1 day';
  end if;

  if v_hits <= p_limit then
    return 0;
  end if;
  return greatest(1, ceil(extract(epoch from (v_start + make_interval(secs => p_window_seconds) - now())))::int);
end;
$$;

revoke all on function public.rate_limit_hit(text, int, int) from public, anon, authenticated;
grant execute on function public.rate_limit_hit(text, int, int) to service_role;
