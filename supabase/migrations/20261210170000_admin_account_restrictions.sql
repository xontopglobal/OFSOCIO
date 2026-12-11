
begin;

-- 1. Apply an account restriction securely.
create or replace function public.admin_apply_account_restriction(
  p_user_id uuid,
  p_restriction_type text,
  p_reason_category text,
  p_ends_at timestamptz default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_actor_role text;
  v_target_role text;
  v_restriction_id uuid;
  v_reason text := btrim(coalesce(p_reason_category, ''));
begin
  if v_actor is null
     or not private.has_permission('accounts.restrict') then
    raise exception 'Account restriction permission required'
      using errcode = '42501';
  end if;

  if p_user_id is null or p_user_id = v_actor then
    raise exception 'Invalid target account'
      using errcode = '22023';
  end if;

  if p_restriction_type is null or p_restriction_type not in (
    'account_access',
    'posting',
    'messaging'
  ) then
    raise exception 'Unsupported restriction type'
      using errcode = '22023';
  end if;

  if char_length(v_reason) < 3 or char_length(v_reason) > 100 then
    raise exception 'Provide a reason between 3 and 100 characters'
      using errcode = '22023';
  end if;

  if p_ends_at is not null and p_ends_at <= now() then
    raise exception 'Restriction end date must be in the future'
      using errcode = '22023';
  end if;

  select ur.role into v_actor_role
  from public.user_roles ur
  where ur.user_id = v_actor;

  select ur.role into v_target_role
  from public.user_roles ur
  where ur.user_id = p_user_id;

  if not exists (
    select 1
    from auth.users u
    where u.id = p_user_id
  ) then
    raise exception 'Member account not found'
      using errcode = 'P0002';
  end if;

  -- Protect super-admin accounts.
  if v_target_role = 'super_admin' then
    raise exception 'Super-admin accounts are protected'
      using errcode = '42501';
  end if;

  -- Only super-admins can restrict administrators.
  if v_target_role = 'admin'
     and v_actor_role <> 'super_admin' then
    raise exception 'Only a super-admin may restrict an administrator'
      using errcode = '42501';
  end if;

  -- Prevent simultaneous duplicate restrictions.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(
      p_user_id::text || ':' || p_restriction_type,
      0
    )
  );

  -- Check for an existing active restriction.
  if exists (
    select 1
    from public.account_restrictions r
    where r.user_id = p_user_id
      and r.restriction_type = p_restriction_type
      and r.lifted_at is null
      and r.starts_at <= now()
      and (r.ends_at is null or r.ends_at > now())
  ) then
    raise exception 'An active restriction of this type already exists'
      using errcode = '23505';
  end if;

  insert into public.account_restrictions (
    user_id,
    restriction_type,
    reason_category,
    starts_at,
    ends_at,
    created_by
  )
  values (
    p_user_id,
    p_restriction_type,
    v_reason,
    now(),
    p_ends_at,
    v_actor
  )
  returning id into v_restriction_id;

  insert into public.staff_audit_log (
    actor_id,
    actor_role,
    action,
    entity_type,
    entity_id,
    details
  )
  values (
    v_actor,
    v_actor_role,
    'member_restriction_created',
    'account_restriction',
    v_restriction_id,
    jsonb_build_object(
      'target_user_id', p_user_id,
      'restriction_type', p_restriction_type,
      'reason_category', v_reason,
      'ends_at', p_ends_at
    )
  );

  return v_restriction_id;
end;
$$;


-- 2. Lift an existing restriction.
create or replace function public.admin_lift_account_restriction(
  p_restriction_id uuid,
  p_reason_category text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_actor_role text;
  v_target_role text;
  v_restriction public.account_restrictions%rowtype;
  v_reason text := btrim(coalesce(p_reason_category, ''));
begin
  if v_actor is null
     or not private.has_permission('accounts.restrict') then
    raise exception 'Account restriction permission required'
      using errcode = '42501';
  end if;

  if p_restriction_id is null then
    raise exception 'Restriction ID is required'
      using errcode = '22023';
  end if;

  if char_length(v_reason) > 100 then
    raise exception 'Reason cannot exceed 100 characters'
      using errcode = '22023';
  end if;

  select ur.role into v_actor_role
  from public.user_roles ur
  where ur.user_id = v_actor;

  select *
  into v_restriction
  from public.account_restrictions
  where id = p_restriction_id
  for update;

  if not found then
    raise exception 'Restriction not found'
      using errcode = 'P0002';
  end if;

  if v_restriction.lifted_at is not null then
    raise exception 'Restriction has already been lifted'
      using errcode = '22023';
  end if;

  select ur.role into v_target_role
  from public.user_roles ur
  where ur.user_id = v_restriction.user_id;

  if v_target_role = 'super_admin' then
    raise exception 'Super-admin accounts are protected'
      using errcode = '42501';
  end if;

  if v_target_role = 'admin'
     and v_actor_role <> 'super_admin' then
    raise exception 'Only a super-admin may modify an administrator restriction'
      using errcode = '42501';
  end if;

  update public.account_restrictions
  set lifted_at = now(),
      lifted_by = v_actor
  where id = p_restriction_id;

  insert into public.staff_audit_log (
    actor_id,
    actor_role,
    action,
    entity_type,
    entity_id,
    details
  )
  values (
    v_actor,
    v_actor_role,
    'member_restriction_lifted',
    'account_restriction',
    p_restriction_id,
    jsonb_build_object(
      'target_user_id', v_restriction.user_id,
      'restriction_type', v_restriction.restriction_type,
      'original_reason', v_restriction.reason_category,
      'lift_reason', nullif(v_reason, '')
    )
  );

  return p_restriction_id;
end;
$$;


-- 3. List a member's restriction history.
create or replace function public.admin_list_member_restrictions(
  p_user_id uuid
)
returns table (
  id uuid,
  restriction_type text,
  reason_category text,
  starts_at timestamptz,
  ends_at timestamptz,
  created_by uuid,
  lifted_at timestamptz,
  lifted_by uuid,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null
     or not private.has_permission('accounts.restrict') then
    raise exception 'Account restriction permission required'
      using errcode = '42501';
  end if;

  if p_user_id is null then
    raise exception 'Member ID is required'
      using errcode = '22023';
  end if;

  return query
  select
    r.id,
    r.restriction_type,
    r.reason_category,
    r.starts_at,
    r.ends_at,
    r.created_by,
    r.lifted_at,
    r.lifted_by,
    r.created_at
  from public.account_restrictions r
  where r.user_id = p_user_id
  order by r.created_at desc
  limit 100;
end;
$$;


-- 4. Restrict function execution and grant authenticated RPC access.
revoke all on function public.admin_apply_account_restriction(uuid,text,text,timestamptz)
  from public, anon, authenticated;

revoke all on function public.admin_lift_account_restriction(uuid,text)
  from public, anon, authenticated;

revoke all on function public.admin_list_member_restrictions(uuid)
  from public, anon, authenticated;

grant execute on function public.admin_apply_account_restriction(uuid,text,text,timestamptz)
  to authenticated;

grant execute on function public.admin_lift_account_restriction(uuid,text)
  to authenticated;

grant execute on function public.admin_list_member_restrictions(uuid)
  to authenticated;

commit;
