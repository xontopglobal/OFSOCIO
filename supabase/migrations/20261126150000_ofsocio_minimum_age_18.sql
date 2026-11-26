-- Enforce Ofsocio's 18+ registration policy at the database boundary.
-- Date of birth is kept in Supabase Auth metadata and is not copied to public profiles.
create or replace function public.enforce_ofsocio_minimum_age()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog
as $$
declare
  v_birth_text text;
  v_birth_date date;
begin
  v_birth_text := new.raw_user_meta_data ->> 'date_of_birth';

  if v_birth_text is null or v_birth_text !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then
    raise exception using
      errcode = '22023',
      message = 'Ofsocio requires a valid date of birth and is available only to people aged 18 and above.';
  end if;

  begin
    v_birth_date := v_birth_text::date;
  exception
    when others then
      raise exception using
        errcode = '22023',
        message = 'Enter a valid date of birth. Ofsocio is available only to people aged 18 and above.';
  end;

  if v_birth_date > current_date then
    raise exception using
      errcode = '22023',
      message = 'Date of birth cannot be in the future.';
  end if;

  if v_birth_date > (current_date - interval '18 years')::date then
    raise exception using
      errcode = '22023',
      message = 'Ofsocio is available only to people aged 18 and above.';
  end if;

  return new;
end;
$$;

drop trigger if exists enforce_ofsocio_minimum_age_on_auth_user on auth.users;
create trigger enforce_ofsocio_minimum_age_on_auth_user
before insert on auth.users
for each row
execute procedure public.enforce_ofsocio_minimum_age();

revoke all on function public.enforce_ofsocio_minimum_age() from public, anon, authenticated;


-- Mark a newly registered member as age-eligible based on the validated
-- self-declared DOB. This is not third-party identity/age verification.
-- Preserve the existing profile, role and free-entitlement bootstrap behavior.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.profiles(id, display_name, date_of_birth)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'display_name',''),
    (new.raw_user_meta_data->>'date_of_birth')::date
  )
  on conflict (id) do nothing;

  insert into public.user_roles(user_id, role)
  values (new.id, 'user')
  on conflict (user_id) do nothing;

  insert into public.age_assurance(user_id, status, method, verified_at)
  values (new.id, 'eligible', 'self_declared_dob', null)
  on conflict (user_id) do nothing;

  insert into public.user_entitlements(user_id, entitlement_key, plan_code)
  select new.id, pe.entitlement_key, 'free'
  from public.plan_entitlements pe
  where pe.plan_code = 'free' and pe.enabled
  on conflict (user_id, entitlement_key) do nothing;

  return new;
end;
$$;


-- Keep the private profile DOB consistent with the 18+ registration policy.
-- Existing accounts with no DOB may add one; once present it cannot be cleared
-- or changed to an under-18 date through the member profile RPC.
create or replace function public.enforce_profile_minimum_age_on_dob_change()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog
as $$
begin
  if new.date_of_birth is distinct from old.date_of_birth then
    if new.date_of_birth is null and old.date_of_birth is not null then
      raise exception 'Date of birth cannot be removed after it has been set.'
        using errcode = '22023';
    end if;
    if new.date_of_birth is not null
      and new.date_of_birth > (current_date - interval '18 years')::date then
      raise exception 'Ofsocio is available only to people aged 18 and above.'
        using errcode = '22023';
    end if;
  end if;
  return new;
end;
$$;

revoke all on function public.enforce_profile_minimum_age_on_dob_change() from public, anon, authenticated;

drop trigger if exists enforce_profile_minimum_age_on_dob_change on public.profiles;
create trigger enforce_profile_minimum_age_on_dob_change
before update of date_of_birth on public.profiles
for each row
execute procedure public.enforce_profile_minimum_age_on_dob_change();
