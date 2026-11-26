-- Compatibility repair for older Ofsocio events tables. Run before
-- 20261126143000_ofsocio_discover_events_profile.sql.
-- Backfill legacy rows from created_at so the app can safely order/filter events.

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id) on delete cascade,
  title text,
  description text,
  starts_at timestamptz,
  location text,
  external_url text,
  status text default 'published',
  created_at timestamptz not null default now()
);

alter table public.events add column if not exists owner_id uuid references auth.users(id) on delete cascade;
alter table public.events add column if not exists title text;
alter table public.events add column if not exists description text;
alter table public.events add column if not exists starts_at timestamptz;
alter table public.events add column if not exists location text;
alter table public.events add column if not exists external_url text;
alter table public.events add column if not exists status text default 'published';
alter table public.events add column if not exists created_at timestamptz not null default now();

update public.events set starts_at = created_at where starts_at is null;
update public.events set status = 'published' where status is null or btrim(status) = '';

create index if not exists events_public_starts_at_idx on public.events(status, starts_at);
create index if not exists events_owner_created_idx on public.events(owner_id, created_at desc);

-- Keep events member-only; the follow-up migration installs the final policies.
alter table public.events enable row level security;
revoke all on public.events from public, anon;
grant select, insert, update, delete on public.events to authenticated;
