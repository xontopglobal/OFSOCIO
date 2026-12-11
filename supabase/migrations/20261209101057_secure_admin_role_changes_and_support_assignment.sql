-- OFSOCIO production migration
-- Version: 20261209101057
-- Name: secure_admin_role_changes_and_support_assignment
-- Applied and verified in the Supabase production project.
--
-- Changes:
-- 1. Serialize admin role changes and re-check authorization after the lock.
-- 2. Preserve existing support-ticket assignment when the legacy RPC receives
--    a NULL assignee.
-- 3. Add an explicit four-argument RPC for intentional assignment clearing.

create or replace function public.admin_set_member_role(
  p_user_id uuid,
  p_role text,
  p_reason text default null
)
returns text
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  caller_role text;
  target_role text;
  super_admin_count integer;
begin
  if auth.uid() is null then
    raise exception 'Admin access required' using errcode = '42501';
  end if;

  -- Serialize role changes made through this RPC, then re-check authorization
  -- after acquiring the lock so a queued caller cannot rely on stale access.
  perform pg_advisory_xact_lock(1481593167, 1);

  if not public.ofsocio_admin_check() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;

  if p_role is null or p_role not in ('user','moderator','support','admin','super_admin') then
    raise exception 'Invalid role' using errcode = '22023';
  end if;

  if p_user_id is null or p_user_id = auth.uid() then
    raise exception 'You cannot change your own role' using errcode = '42501';
  end if;

  select role into caller_role
  from public.user_roles
  where user_id = auth.uid();

  select role into target_role
  from public.user_roles
  where user_id = p_user_id;

  if not exists (select 1 from auth.users where id = p_user_id) then
    raise exception 'Member not found';
  end if;

  if caller_role <> 'super_admin'
     and (p_role in ('admin','super_admin') or target_role in ('admin','super_admin')) then
    raise exception 'Only a super administrator can grant or modify admin roles'
      using errcode = '42501';
  end if;

  if target_role = 'super_admin' and p_role <> 'super_admin' then
    select count(*) into super_admin_count
    from public.user_roles
    where role = 'super_admin';

    if super_admin_count <= 1 then
      raise exception 'The last super administrator cannot be demoted'
        using errcode = '42501';
    end if;
  end if;

  insert into public.user_roles(user_id, role)
  values (p_user_id, p_role)
  on conflict (user_id) do update set role = excluded.role;

  insert into public.staff_audit_log(
    actor_id, actor_role, action, entity_type, entity_id, details
  )
  values (
    auth.uid(), caller_role, 'member_role_changed', 'member', p_user_id,
    jsonb_build_object(
      'previous_role', coalesce(target_role, 'user'),
      'new_role', p_role,
      'reason', left(coalesce(p_reason, ''), 500)
    )
  );

  return p_role;
end;
$function$;

revoke all on function public.admin_set_member_role(uuid, text, text) from public;
revoke all on function public.admin_set_member_role(uuid, text, text) from anon;
grant execute on function public.admin_set_member_role(uuid, text, text) to authenticated;


create or replace function public.ofsocio_staff_update_support_ticket(
  p_ticket_id uuid,
  p_status text,
  p_assigned_to uuid,
  p_clear_assignment boolean
)
returns public.support_tickets
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_before public.support_tickets;
  v_after public.support_tickets;
  v_role text;
  v_new_assignee uuid;
begin
  if auth.uid() is null or not public.ofsocio_is_support_staff() then
    raise exception 'Customer-service staff access required' using errcode = '42501';
  end if;

  if p_status is null
     or p_status not in ('open','in_progress','waiting_customer','escalated','resolved','closed') then
    raise exception 'Invalid support status' using errcode = '22023';
  end if;

  if p_clear_assignment is null then
    raise exception 'Assignment instruction is required' using errcode = '22023';
  end if;

  if p_clear_assignment and p_assigned_to is not null then
    raise exception 'Choose either an assignee or clear assignment, not both'
      using errcode = '22023';
  end if;

  if p_assigned_to is not null
     and not exists (
       select 1
       from public.user_roles
       where user_id = p_assigned_to
         and role in ('support','admin','super_admin')
     ) then
    raise exception 'Assignee must have a customer-service or admin role'
      using errcode = '42501';
  end if;

  select role into v_role
  from public.user_roles
  where user_id = auth.uid();

  select * into v_before
  from public.support_tickets
  where id = p_ticket_id
  for update;

  if not found then
    raise exception 'Support ticket not found' using errcode = 'P0002';
  end if;

  if p_clear_assignment then
    v_new_assignee := null;
  else
    v_new_assignee := coalesce(p_assigned_to, v_before.assigned_to);
  end if;

  update public.support_tickets
  set status = p_status,
      assigned_to = v_new_assignee,
      updated_at = now()
  where id = p_ticket_id
  returning * into v_after;

  insert into public.staff_audit_log(
    actor_id, actor_role, action, entity_type, entity_id, details
  )
  values (
    auth.uid(), v_role, 'support_ticket_updated', 'support_ticket', p_ticket_id,
    jsonb_build_object(
      'previous_status', v_before.status,
      'new_status', v_after.status,
      'previous_assignee', v_before.assigned_to,
      'new_assignee', v_after.assigned_to
    )
  );

  return v_after;
end;
$function$;

-- Do not give the new overload PostgreSQL's default PUBLIC EXECUTE access.
revoke all on function public.ofsocio_staff_update_support_ticket(uuid, text, uuid, boolean) from public;
revoke all on function public.ofsocio_staff_update_support_ticket(uuid, text, uuid, boolean) from anon;
grant execute on function public.ofsocio_staff_update_support_ticket(uuid, text, uuid, boolean) to authenticated;

-- Preserve the existing three-argument RPC contract for existing clients.
-- A NULL assignee now preserves the current assignment; use the four-argument
-- overload with p_clear_assignment=true when staff intentionally unassign.
create or replace function public.ofsocio_staff_update_support_ticket(
  p_ticket_id uuid,
  p_status text,
  p_assigned_to uuid default null
)
returns public.support_tickets
language sql
security definer
set search_path to 'public', 'pg_temp'
as $function$
  select public.ofsocio_staff_update_support_ticket(
    p_ticket_id, p_status, p_assigned_to, false
  );
$function$;

revoke all on function public.ofsocio_staff_update_support_ticket(uuid, text, uuid) from public;
revoke all on function public.ofsocio_staff_update_support_ticket(uuid, text, uuid) from anon;
grant execute on function public.ofsocio_staff_update_support_ticket(uuid, text, uuid) to authenticated;
