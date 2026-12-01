-- Ofsocio customer ticket creation: atomically create the ticket and its first message.
-- Customer identity is always taken from auth.uid(); callers cannot create tickets for others.
create or replace function public.support_create_ticket_with_message(
  p_subject text,
  p_category text,
  p_description text
)
returns public.support_tickets
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := (select auth.uid());
  ticket_row public.support_tickets%rowtype;
  clean_subject text := btrim(coalesce(p_subject, ''));
  clean_category text := lower(btrim(coalesce(p_category, '')));
  clean_description text := btrim(coalesce(p_description, ''));
begin
  if actor_id is null then
    raise exception 'Sign in before creating a support ticket.' using errcode = '42501';
  end if;
  if char_length(clean_subject) < 3 or char_length(clean_subject) > 120 then
    raise exception 'Subject must contain 3 to 120 characters.' using errcode = '22023';
  end if;
  if clean_category not in ('account','privacy','business','payments','safety','technical','other') then
    raise exception 'Choose a valid support category.' using errcode = '22023';
  end if;
  if char_length(clean_description) < 10 or char_length(clean_description) > 5000 then
    raise exception 'Description must contain 10 to 5,000 characters.' using errcode = '22023';
  end if;

  insert into public.support_tickets (requester_id, subject, category, description, status, assigned_to)
  values (actor_id, clean_subject, clean_category, clean_description, 'open', null)
  returning * into ticket_row;

  insert into public.support_ticket_messages (ticket_id, sender_id, sender_kind, body)
  values (ticket_row.id, actor_id, 'customer', clean_description);

  return ticket_row;
end;
$$;

revoke all on function public.support_create_ticket_with_message(text,text,text) from public, anon, authenticated;
grant execute on function public.support_create_ticket_with_message(text,text,text) to authenticated;

comment on function public.support_create_ticket_with_message(text,text,text) is
  'Creates a member-owned support ticket and its opening message atomically using the authenticated user identity.';
