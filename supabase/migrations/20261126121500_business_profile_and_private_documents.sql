-- Expanded business profile fields and owner-only business document storage.
-- Documents are private and are never exposed through the public business directory.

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

do $$
begin
  if not exists (select 1 from pg_catalog.pg_constraint where conrelid='public.businesses'::pg_catalog.regclass and conname='businesses_registration_status_check') then
    alter table public.businesses add constraint businesses_registration_status_check
      check (registration_status in ('registered','unregistered'));
  end if;
  if not exists (select 1 from pg_catalog.pg_constraint where conrelid='public.businesses'::pg_catalog.regclass and conname='businesses_registered_number_required_check') then
    alter table public.businesses add constraint businesses_registered_number_required_check
      check (registration_status <> 'registered' or (registration_number is not null and length(btrim(registration_number)) > 0));
  end if;
end;
$$;

create table if not exists public.business_documents (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  file_name text not null,
  storage_path text not null unique,
  content_type text not null,
  file_size bigint not null check (file_size > 0 and file_size <= 15728640),
  created_at timestamptz not null default now()
);

alter table public.business_documents enable row level security;
revoke all on public.business_documents from public, anon;
grant select, insert, delete on public.business_documents to authenticated;

drop policy if exists "Business documents owner select" on public.business_documents;
create policy "Business documents owner select" on public.business_documents
for select to authenticated
using (owner_id = (select auth.uid()));

drop policy if exists "Business documents owner insert" on public.business_documents;
create policy "Business documents owner insert" on public.business_documents
for insert to authenticated
with check (
  owner_id = (select auth.uid())
  and exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = (select auth.uid()))
);

drop policy if exists "Business documents owner delete" on public.business_documents;
create policy "Business documents owner delete" on public.business_documents
for delete to authenticated
using (owner_id = (select auth.uid()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'business-documents', 'business-documents', false, 15728640,
  array['application/pdf','image/jpeg','image/png','image/webp','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.ms-excel','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','text/csv']
)
on conflict (id) do update set
  public = false,
  file_size_limit = 15728640,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Business document objects owner select" on storage.objects;
create policy "Business document objects owner select" on storage.objects
for select to authenticated
using (bucket_id = 'business-documents' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "Business document objects owner insert" on storage.objects;
create policy "Business document objects owner insert" on storage.objects
for insert to authenticated
with check (bucket_id = 'business-documents' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "Business document objects owner update" on storage.objects;
create policy "Business document objects owner update" on storage.objects
for update to authenticated
using (bucket_id = 'business-documents' and (storage.foldername(name))[1] = (select auth.uid())::text)
with check (bucket_id = 'business-documents' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "Business document objects owner delete" on storage.objects;
create policy "Business document objects owner delete" on storage.objects
for delete to authenticated
using (bucket_id = 'business-documents' and (storage.foldername(name))[1] = (select auth.uid())::text);
