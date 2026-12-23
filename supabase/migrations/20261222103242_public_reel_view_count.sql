-- OFSOCIO: public-safe unique Reel view totals.
-- The existing record_reel_view RPC remains the only view insertion path.
create or replace function public.get_reel_view_count(p_reel_id uuid)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_creator_id uuid;
  v_count bigint;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  select r.creator_id into v_creator_id
  from public.reels r
  where r.id = p_reel_id
    and r.status = 'published';

  if v_creator_id is null then
    raise exception 'Reel is unavailable';
  end if;

  if private.ofsocio_blocked_with(v_creator_id) then
    raise exception 'Reel is unavailable';
  end if;

  if not private.ofsocio_member_is_eligible(auth.uid(), false) then
    raise exception 'Account is not eligible to view Reel statistics';
  end if;

  if v_creator_id <> auth.uid()
     and not private.ofsocio_profile_visible(v_creator_id) then
    raise exception 'Reel is unavailable';
  end if;

  select count(*) into v_count
  from public.reel_views rv
  where rv.reel_id = p_reel_id;

  return coalesce(v_count, 0);
end;
$$;

revoke all on function public.get_reel_view_count(uuid) from public, anon;
grant execute on function public.get_reel_view_count(uuid) to authenticated;
