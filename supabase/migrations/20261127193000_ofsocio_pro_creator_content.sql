-- Ofsocio Pro Studio: premium-exclusive creator content.
-- Existing posts, profiles, memberships and campaigns are not modified.
begin;

create table if not exists public.premium_creator_content (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 140),
  content_type text not null default 'exclusive_post'
    check (content_type in ('exclusive_post','tutorial','resource','behind_scenes','member_offer')),
  teaser text check (teaser is null or char_length(teaser) <= 300),
  body text not null check (char_length(trim(body)) between 1 and 20000),
  resource_url text check (resource_url is null or resource_url ~* '^https://'),
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists premium_creator_content_published_created_idx
  on public.premium_creator_content(created_at desc)
  where is_published = true;
create index if not exists premium_creator_content_owner_created_idx
  on public.premium_creator_content(owner_id, created_at desc);

alter table public.premium_creator_content enable row level security;
revoke all on public.premium_creator_content from anon;
grant select, insert, update, delete on public.premium_creator_content to authenticated;

create or replace function public.has_active_ofsocio_creator_plan()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_entitlements ue
    join public.subscriptions s on s.id = ue.source_subscription_id
    where ue.user_id = auth.uid()
      and ue.plan_code in ('premium','business_pro')
      and ue.entitlement_key in ('creator.tools','business.profile')
      and s.user_id = auth.uid()
      and s.status = 'active'
      and s.current_period_end > now()
  );
$$;

revoke all on function public.has_active_ofsocio_creator_plan() from public, anon;
grant execute on function public.has_active_ofsocio_creator_plan() to authenticated;

drop policy if exists "Premium creators read eligible content" on public.premium_creator_content;
create policy "Premium creators read eligible content"
  on public.premium_creator_content
  for select to authenticated
  using (
    owner_id = auth.uid()
    or (is_published = true and public.has_active_ofsocio_creator_plan())
  );

drop policy if exists "Premium creators insert own content" on public.premium_creator_content;
create policy "Premium creators insert own content"
  on public.premium_creator_content
  for insert to authenticated
  with check (
    owner_id = auth.uid()
    and (is_published = false or public.has_active_ofsocio_creator_plan())
  );

drop policy if exists "Premium creators update own content" on public.premium_creator_content;
create policy "Premium creators update own content"
  on public.premium_creator_content
  for update to authenticated
  using (owner_id = auth.uid())
  with check (
    owner_id = auth.uid()
    and (is_published = false or public.has_active_ofsocio_creator_plan())
  );

drop policy if exists "Owners delete their premium content" on public.premium_creator_content;
create policy "Owners delete their premium content"
  on public.premium_creator_content
  for delete to authenticated
  using (owner_id = auth.uid());

commit;
