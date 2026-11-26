-- Add an owner-uploadable profile cover image using the existing private avatars bucket.
alter table public.profiles
  add column if not exists cover_url text;

grant select (cover_url) on table public.profiles to authenticated;
grant update (cover_url) on table public.profiles to authenticated;

create or replace function public.validate_profile_cover_path()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog
as $$
begin
  if new.cover_url is distinct from old.cover_url and new.cover_url is not null then
    if pg_catalog.split_part(new.cover_url, '/', 1) <> new.id::text
      or not exists (
        select 1
        from storage.objects as cover_object
        where cover_object.bucket_id = 'avatars'
          and cover_object.name = new.cover_url
          and (storage.foldername(cover_object.name))[1] = new.id::text
      ) then
      raise exception 'Cover photo must reference an existing object in the profile owner folder.'
        using errcode = '23514';
    end if;
  end if;
  return new;
end;
$$;

revoke all on function public.validate_profile_cover_path() from public, anon, authenticated;

drop trigger if exists validate_profile_cover_path on public.profiles;
create trigger validate_profile_cover_path
before update of cover_url on public.profiles
for each row execute function public.validate_profile_cover_path();
