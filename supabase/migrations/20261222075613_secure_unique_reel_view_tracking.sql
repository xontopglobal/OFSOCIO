-- OFSOCIO: secure unique Reel view tracking.
-- Record one eligible view per member and Reel.
-- Only Reel creators can directly read their own view records.

create table if not exists public.reel_views (
  reel_id uuid not null references public.reels(id) on delete cascade,
  viewer_id uuid not null references auth.users(id) on delete cascade,
  viewed_at timestamptz not null default now(),
  primary key (reel_id, viewer_id)
);

alter table public.reel_views enable row level security;

revoke all on table public.reel_views from public, anon, authenticated;
grant insert, select on table public.reel_views to authenticated;

create policy "Members record eligible reel views"
on public.reel_views
for insert
to authenticated
with check (
  viewer_id = (select auth.uid())
  and exists (
    select 1
    from public.reels r
    where r.id = reel_views.reel_id
      and r.status = 'published'
      and private.ofsocio_member_is_eligible((select auth.uid()), false)
      and not private.ofsocio_blocked_with(r.creator_id)
      and (
        r.creator_id = (select auth.uid())
        or private.ofsocio_profile_visible(r.creator_id)
      )
  )
);

create policy "Creators read own reel view totals"
on public.reel_views
for select
to authenticated
using (
  exists (
    select 1
    from public.reels r
    where r.id = reel_views.reel_id
      and r.creator_id = (select auth.uid())
  )
);

create or replace function public.record_reel_view(p_reel_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  viewer_id uuid := (select auth.uid());
  creator uuid;
  inserted boolean := false;
begin
  if viewer_id is null then
    raise exception 'Sign in to view Reels.' using errcode = '42501';
  end if;

  select r.creator_id into creator
  from public.reels r
  where r.id = p_reel_id
    and r.status = 'published'
    and private.ofsocio_member_is_eligible(viewer_id, false)
    and not private.ofsocio_blocked_with(r.creator_id)
    and (
      r.creator_id = viewer_id
      or private.ofsocio_profile_visible(r.creator_id)
    );

  if creator is null then
    raise exception 'This Reel is unavailable.' using errcode = '42501';
  end if;

  if creator = viewer_id then
    return false;
  end if;

  insert into public.reel_views(reel_id, viewer_id)
  values (p_reel_id, viewer_id)
  on conflict (reel_id, viewer_id) do nothing;

  inserted := found;
  return inserted;
end;
$$;

revoke all on function public.record_reel_view(uuid) from public, anon, authenticated;
grant execute on function public.record_reel_view(uuid) to authenticated;

comment on table public.reel_views is
  'Unique Reel view records. Viewer records are visible only to the Reel creator; other members receive aggregate counts through a permission-checked RPC.';
