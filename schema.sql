create extension if not exists pgcrypto;

create table if not exists public.cyberlab_visits(
  id uuid primary key default gen_random_uuid(),
  session_code text not null,
  device text not null,
  browser text not null,
  screen_size text not null,
  language text,
  created_at timestamptz not null default now()
);

create table if not exists public.cyberlab_events(
  id uuid primary key default gen_random_uuid(),
  visit_id uuid not null references public.cyberlab_visits(id) on delete cascade,
  event_type text not null check(event_type in ('claim_clicked','simulation_completed')),
  created_at timestamptz not null default now()
);

alter table public.cyberlab_visits enable row level security;
alter table public.cyberlab_events enable row level security;

drop policy if exists "participants can create demo visits" on public.cyberlab_visits;
drop policy if exists "participants can create demo events" on public.cyberlab_events;
drop policy if exists "authenticated instructors can read visits" on public.cyberlab_visits;
drop policy if exists "authenticated instructors can read events" on public.cyberlab_events;
drop policy if exists "instructors with app role can read visits" on public.cyberlab_visits;
drop policy if exists "instructors with app role can read events" on public.cyberlab_events;

create policy "participants can create demo visits"
on public.cyberlab_visits for insert to anon
with check (
  length(session_code) between 10 and 80
  and length(device) between 1 and 39
  and length(browser) between 1 and 39
  and length(screen_size) between 1 and 29
);

create policy "participants can create demo events"
on public.cyberlab_events for insert to anon
with check (event_type in ('claim_clicked','simulation_completed'));

create policy "instructors with app role can read visits"
on public.cyberlab_visits for select to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'instructor');

create policy "instructors with app role can read events"
on public.cyberlab_events for select to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'instructor');
