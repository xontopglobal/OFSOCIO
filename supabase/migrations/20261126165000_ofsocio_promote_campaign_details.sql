-- Ofsocio Promote: campaign configuration and estimate metadata.
-- Advertisers may create pending_review campaigns through the existing RLS policy.
alter table public.ad_campaigns
  add column if not exists objective text not null default 'business_discovery'
    check (objective in ('website_visits','business_discovery','product_interest')),
  add column if not exists audience text not null default 'Nigeria',
  add column if not exists duration_days integer not null default 7
    check (duration_days in (1,3,7,14,30)),
  add column if not exists estimated_reach_low bigint not null default 0
    check (estimated_reach_low >= 0),
  add column if not exists estimated_reach_high bigint not null default 0
    check (estimated_reach_high >= estimated_reach_low);

create index if not exists ad_campaigns_pending_review_created_idx
  on public.ad_campaigns(status, created_at desc)
  where status = 'pending_review';
