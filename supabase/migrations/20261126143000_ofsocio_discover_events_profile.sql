-- Ofsocio member experience foundation: private profile fields, business schema
-- compatibility, discoverable events, and externally hosted live rooms.

-- Repair older production databases that do not yet have the business category.
alter table public.businesses
  add column if not exists business_type text not null default 'other',
  add column if not exists registration_status text not null default 'unregistered',
  add column if not exists registration_number text,
  add column if not exists contact_email text,
  add column if not exists contact_phone text,
  add column if not exists address_line text,
  add column if not exists city text,
  add column if not exists state_region text,
  add column if not exists postal_code text;

-- DOB and phone are private account fields. They are only returned through
-- SECURITY DEFINER functions scoped to auth.uid(); never grant broad profile reads.
alter table public.profiles
  add column if not exists phone_e164 text,
  add column if not exists date_of_birth date;

create or replace function public.get_my_private_profile_fields()
returns table(phone_e164 text, date_of_birth date)
language sql stable security definer set search_path = public
as $$
  select p.phone_e164, p.date_of_birth
  from public.profiles p
  where p.id = (select auth.uid());
$$;

create or replace function public.update_my_private_profile_fields(
  p_phone_e164 text,
  p_date_of_birth date
)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if p_phone_e164 is not null and p_phone_e164 !~ '^\+[1-9][0-9]{7,14}$' then
    raise exception 'Phone number must use international E.164 format, for example +2348012345678';
  end if;
  if p_date_of_birth is not null and (p_date_of_birth > current_date or p_date_of_birth < current_date - interval '120 years') then
    raise exception 'Enter a valid date of birth';
  end if;
  update public.profiles
  set phone_e164 = p_phone_e164,
      date_of_birth = p_date_of_birth,
      updated_at = now()
  where id = auth.uid();
  if not found then raise exception 'Profile not found'; end if;
end;
$$;
revoke all on function public.get_my_private_profile_fields() from public, anon;
revoke all on function public.update_my_private_profile_fields(text,date) from public, anon;
grant execute on function public.get_my_private_profile_fields() to authenticated;
grant execute on function public.update_my_private_profile_fields(text,date) to authenticated;

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (length(btrim(title)) between 3 and 120),
  description text,
  starts_at timestamptz not null,
  location text,
  external_url text,
  status text not null default 'published' check (status in ('published','cancelled')),
  created_at timestamptz not null default now()
);
create index if not exists events_public_starts_at_idx on public.events(status,starts_at);
create index if not exists events_owner_created_idx on public.events(owner_id,created_at desc);
alter table public.events enable row level security;
revoke all on public.events from public, anon;
grant select, insert, update, delete on public.events to authenticated;
drop policy if exists "Published events visible to members" on public.events;
create policy "Published events visible to members" on public.events
for select to authenticated using (status = 'published' or owner_id = (select auth.uid()));
drop policy if exists "Members create own events" on public.events;
create policy "Members create own events" on public.events
for insert to authenticated with check (owner_id = (select auth.uid()));
drop policy if exists "Owners update own events" on public.events;
create policy "Owners update own events" on public.events
for update to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
drop policy if exists "Owners delete own events" on public.events;
create policy "Owners delete own events" on public.events
for delete to authenticated using (owner_id = (select auth.uid()));

create table if not exists public.event_attendees (
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(event_id,user_id)
);
create index if not exists event_attendees_user_idx on public.event_attendees(user_id,created_at desc);
alter table public.event_attendees enable row level security;
revoke all on public.event_attendees from public, anon;
grant select, insert, delete on public.event_attendees to authenticated;
drop policy if exists "Members read own event RSVPs" on public.event_attendees;
create policy "Members read own event RSVPs" on public.event_attendees
for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "Members RSVP to published events" on public.event_attendees;
create policy "Members RSVP to published events" on public.event_attendees
for insert to authenticated with check (
  user_id = (select auth.uid()) and exists (
    select 1 from public.events e where e.id = event_id and e.status = 'published'
  )
);
drop policy if exists "Members cancel own RSVP" on public.event_attendees;
create policy "Members cancel own RSVP" on public.event_attendees
for delete to authenticated using (user_id = (select auth.uid()));

-- Ofsocio schedules and lists live rooms. Actual video broadcast is provided by
-- the host's stream provider until native live video infrastructure is added.
create table if not exists public.live_sessions (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (length(btrim(title)) between 3 and 120),
  description text,
  stream_url text not null,
  status text not null default 'scheduled' check (status in ('scheduled','live','ended')),
  starts_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists live_sessions_status_starts_idx on public.live_sessions(status,starts_at);
create index if not exists live_sessions_host_created_idx on public.live_sessions(host_id,created_at desc);
alter table public.live_sessions enable row level security;
revoke all on public.live_sessions from public, anon;
grant select, insert, update, delete on public.live_sessions to authenticated;
drop policy if exists "Scheduled and live rooms visible" on public.live_sessions;
create policy "Scheduled and live rooms visible" on public.live_sessions
for select to authenticated using (status in ('scheduled','live') or host_id = (select auth.uid()));
drop policy if exists "Members schedule own live rooms" on public.live_sessions;
create policy "Members schedule own live rooms" on public.live_sessions
for insert to authenticated with check (host_id = (select auth.uid()));
drop policy if exists "Hosts update own live rooms" on public.live_sessions;
create policy "Hosts update own live rooms" on public.live_sessions
for update to authenticated using (host_id = (select auth.uid())) with check (host_id = (select auth.uid()));
drop policy if exists "Hosts delete own live rooms" on public.live_sessions;
create policy "Hosts delete own live rooms" on public.live_sessions
for delete to authenticated using (host_id = (select auth.uid()));
