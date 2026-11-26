# Ofsocio v8 — page design and Promote service update

This package builds on the Ofsocio 18+ UI/UX repair v7.

## Included
- Individual visual treatment for each member destination, including a redesigned homepage/feed header and page-specific surface colors.
- Accessible contrast on dark hero, membership and promotion containers; centered membership-card content; larger typography and responsive layout.
- Respect for reduced-motion settings.
- Promote flow from the Business workspace: product/service name, objective, budget, currency, audience and duration (1, 3, 7, 14 or 30 days).
- Pending-review campaign submission to `public.ad_campaigns`, member campaign history and provisional estimated reach preview.
- New Supabase migration: `20261126165000_ofsocio_promote_campaign_details.sql`.
- Existing 18+ eligibility requirement retained.

## Required before testing Promote
1. Apply the new migration in Supabase SQL Editor.
2. Confirm the existing advertiser RLS policy allows the signed-in user to insert only their own `pending_review` campaigns.
3. The staff/admin dashboard campaign review interface, payment verification, ad delivery, actual reach reporting and activation still need to be integrated. This package does not falsely mark a campaign as live.
4. The CPM values shown are provisional demonstration assumptions. Set real pricing and inventory logic before production launch.

## Validation
- 3 age-eligibility tests passed.
- 8 staff API access/data tests passed.
- TypeScript JSX parser validation passed for the web source.
- Vite production build could not be run in this environment because package installation timed out and Vite was unavailable. Run `npm install` then `npm run build` in `apps/web` on the development machine.


## v9 follow-up included in this archive
See `OFSOCIO_V9_GROUP_CATEGORY_PREMIUM_CONTRAST.md` for the group category persistence and white premium text correction.
