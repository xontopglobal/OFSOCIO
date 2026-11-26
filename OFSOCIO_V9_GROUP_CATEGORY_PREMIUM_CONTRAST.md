# Ofsocio v9 — group categories and premium contrast

Built on v8, retaining the distinct page designs and the Ofsocio Promote business campaign entry point.

## Corrections
- Premium/membership card text is now explicitly white with full opacity and stronger selected-card contrast.
- Group creation includes a category selector for business, marketplace, services, education, technology, health, creators, nonprofit, food, fashion, agriculture, entertainment, sports, travel and general communities.
- Category is persisted on `public.groups`, shown in group discovery cards, and included in group search.
- Existing groups are preserved and default to `general`.
- Private and hidden visibility choices are shown with a clear explanation in the UI; existing RLS still controls access.

## Required database step
Apply `supabase/migrations/20261126170000_ofsocio_group_categories.sql` in Supabase SQL Editor before testing group creation. It adds only the category column/constraint and the minimal authenticated column grants. It does not recreate the groups table or delete existing rows.

## Promote status
The v8 Promote flow remains included: business owner submits a campaign request as `pending_review`. Payment verification, staff review integration, actual ad delivery and production reach reporting remain separate required backend/admin work. Do not treat a pending request as an active ad.

## Validation
Source edits are syntactically structured; run `npm install` and `npm run build` in `apps/web` on the local development machine, then test group create/list/search and the Promote form against Supabase after applying the migration.
