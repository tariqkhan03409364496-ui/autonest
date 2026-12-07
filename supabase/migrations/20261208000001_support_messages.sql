-- =============================================================================
-- AutoNest: customer support messages (contact form and fraud reports)
-- =============================================================================
-- Run once: Supabase Dashboard -> SQL Editor -> New query -> paste -> Run
-- Anyone (logged in or not) can send a message. Only admins can read them.
-- =============================================================================

create type public.support_topic  as enum ('general', 'advertisement', 'payment', 'fraud', 'technical', 'other');
create type public.support_status as enum ('new', 'in_progress', 'resolved', 'spam');

create table public.support_messages (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references public.profiles (id) on delete set null,
  name        text not null check (char_length(btrim(name)) between 2 and 80),
  email       text not null check (char_length(email) <= 254 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone       text check (phone is null or phone ~ '^\+?[0-9 ()-]{7,20}$'),
  topic       public.support_topic not null default 'general',
  subject     text not null check (char_length(btrim(subject)) between 3 and 120),
  message     text not null check (char_length(btrim(message)) between 10 and 3000),
  car_ref     text check (char_length(car_ref) <= 300), -- optional link or ID of an ad being reported
  status      public.support_status not null default 'new',
  admin_note  text check (char_length(admin_note) <= 1000),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index support_messages_status_idx on public.support_messages (status, created_at desc);
create index support_messages_user_idx   on public.support_messages (user_id);

create trigger set_updated_at before update on public.support_messages
  for each row execute function public.set_updated_at();

alter table public.support_messages enable row level security;

create policy "Anyone can send a support message" on public.support_messages
  for insert to anon, authenticated
  with check (
    status = 'new' and admin_note is null
    and (user_id is null or user_id = (select auth.uid()))
  );
create policy "Admins manage support messages" on public.support_messages
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

grant insert on public.support_messages to anon, authenticated;
grant select, update, delete on public.support_messages to authenticated;
grant all on public.support_messages to service_role;
