# Ofsocio total UI/UX correction

This package is based on the uploaded `Mavora-repair-ofsocio-0.4.2-support.zip` source and applies a coordinated member-app visual correction.

## Member app changes
- Adds a unified professional light theme with white surfaces, neutral canvas, readable text, accessible form controls, consistent borders, and restrained blue actions.
- Improves sidebar, top bar, cards, profile rail, and responsive spacing.
- FAQ uses a wider two-column help layout and hides the squeezed profile rail.
- Business and Reels use the available workspace width and cleaner presentation.
- Removes the embedded member-app admin dashboard/staff overview and staff dashboard navigation. Member Customer Service remains in member mode for member tickets/help.

## Member app functional corrections
- Removes the nested/double search field treatment and keeps one search container with the search icon and keyboard hint.
- Create action opens the Post / Story / Reel chooser; the options route to the existing member creation experiences.
- Membership now presents distinct Free, Premium and Business / Pro benefit groups, package-specific eligibility, and a selected-package detail panel. Prices remain unavailable until regional price records are configured.
- KYC page includes individual and business verification checklists and document selection UI. It deliberately does not submit or upload identity data until a vetted provider and secure server workflow are connected; do not enter real identity data in this preview.
- Business page includes category, registered/unregistered status, registration number, email, phone, website, address, private file upload/download/delete, contact sharing, publish/draft controls and a promotion setup panel.
- Business document uploads use a private Supabase Storage bucket and owner-only RLS policies. Apply the new migration before using the expanded business page.
- Adds high-contrast text overrides to eliminate the faded/ghost text in membership, verification, business and general content areas.

## Required Supabase migration
Apply this file in the Supabase SQL Editor before testing the expanded business page:

`supabase/migrations/20261126121500_business_profile_and_private_documents.sql`

It adds business profile fields, a private `business_documents` table, a private `business-documents` Storage bucket and owner-only policies. Do not make the documents bucket public. Existing business records remain drafts/published according to their existing status.

## Separate staff applications
- `apps/admin` is a separate admin application.
- `apps/support` is a separate staff/customer-service application.
- They run on their own Vite ports and are not embedded in the member app.
- Admin and support pages must still be protected by server-side role/permission checks and database RLS; hiding a menu is not authorization.

## Run locally (Windows PowerShell)
Install dependencies in each app folder if needed:

```powershell
cd apps/web
npm install
npm run dev
```

For the admin portal, open another terminal at the project root:

```powershell
cd apps/admin
npm install
npm run dev
```

For the staff support portal, open another terminal at the project root:

```powershell
cd apps/support
npm install
npm run dev
```

Use each Vite URL printed in its terminal. Member app defaults to port 5173; admin and support use their configured ports.

## Environment
- Use each app's `.env.example` to create its own `.env`.
- Frontend portals should contain only Supabase URL and public/anon key.
- Never put Supabase service-role keys, OpenAI secrets, or other server secrets in a Vite frontend `.env`.

## Verification note
This package was statically reviewed for the intended portal separation and CSS/JSX edits. A production build should be run locally after `npm install`; build output and screenshots should be reviewed before deployment.

## Business, membership and KYC correction (v3)
- Corrects the faint/ghosted copy by removing text shadows and forcing readable contrast and full opacity on membership, verification, business and general text surfaces.
- Membership packages now have distinct benefits and a selected-plan details section; Premium and Business / Pro include their own advantages, eligibility and verification prerequisites.
- Business creation now collects business category, registered/unregistered status, registration number (when registered), contact email/phone, website, address and description.
- Business workspace supports publishing/drafting, external sharing/contact card, private document upload and signed download, document deletion, and a promotion setup panel.
- Boost setup is intentionally not submitted: the ad campaign/payment/review backend is not connected, and no campaign or charge is fabricated.
- Individual and business KYC screens include a full verification checklist and document selection UI. They are preview-only and do not upload or save real identity data until a vetted provider and secure backend workflow are integrated.
- New migration: `supabase/migrations/20261126121500_business_profile_and_private_documents.sql`. Apply it in Supabase SQL Editor before using the expanded business profile and private file storage. The business documents bucket is private with owner-only policies.


## Member experience follow-up (Discover, profile, Events and Live)
- Adds a real Discover destination with member search and the existing secure follow-request RPC. Discover links to Circles, Business, Groups, Events and Live.
- Replaces the right-rail demo-style member search link with navigation to Discover.
- Profile now separates public profile content from private account details, displays account email, and supports private phone/date-of-birth fields through narrowly scoped RPCs. Email changes are requested through Supabase Auth and may require confirmation.
- Adds Events with event publishing and RSVP, plus Live room scheduling/listing using an external stream URL. Native live video is not claimed; the host's provider carries the video until Ofsocio integrates a streaming provider.
- Adds migration `supabase/migrations/20261126143000_ofsocio_discover_events_profile.sql` for business schema compatibility, private profile RPCs, events, RSVPs and live room records.

### Apply migrations before testing
In Supabase SQL Editor, apply these in order:
1. `supabase/migrations/20261126121500_business_profile_and_private_documents.sql`
2. `supabase/migrations/20261126143000_ofsocio_discover_events_profile.sql`

The first migration creates the private business document table and storage bucket. The second re-adds missing business profile columns idempotently and creates the private profile RPCs, Events/RSVP and Live room tables/policies. This directly addresses the screenshot error `column businesses.business_type does not exist`. Do not make the business documents bucket public.

### Honest feature boundaries
- Business boost UI remains a preparation screen; campaign approval, billing and ad delivery are not enabled.
- KYC/security screens remain explicit about provider/backend integration status.
- Live rooms are scheduled and discovered in Ofsocio, but actual video is external until a vetted streaming provider is integrated.
- Admin and staff applications remain separate from the member app.

## Additional corrections in this update
- Discover includes curated topic chips; selecting a topic opens matching member/post search rather than leaving the topic as a decorative label.
- Help & FAQ answers now cover profile/account, business, Discover, Events/Live and support. The “Open a support case” action navigates to the member ticket workflow; it is no longer an inert demo button.
- Removed the unused embedded sample approval-dashboard component from the member app. Admin review remains in `apps/admin`; staff ticket handling remains in `apps/support`.
- Added `.env.example` files for web, admin, support and API. The API example clearly marks the service-role key as server-only.

## Validation performed for this package
- TypeScript JSX syntax transpilation: 20 JSX files checked, 0 syntax errors.
- API staff-access/data tests: 8 passed.
- Full Vite production build was not completed because `npm install` timed out in this environment. Install dependencies locally and run the web/admin/support builds before deploying.


## Navigation, Premium deep-link and Events compatibility repair (v5)
- Navigation now clears the active search term before changing views. Previously, search results took precedence over the selected destination, which made the app look stuck until sign-out.
- The Explore Premium card now opens Membership with Premium preselected and the package details in view.
- The top notification control opens a polished, honest empty state; it does not invent unread notifications. Notification feed data remains a backend integration task.
- Event creation validates the event link field actually used by the form.
- Added `supabase/migrations/20261126130000_events_schema_compatibility.sql` to add/backfill `events.starts_at` for older database schemas.

### Important Supabase migration order for the Events error
In the Supabase SQL Editor, run these migrations in this order: business/private documents migration `20261126121500`, then `20261126130000_events_schema_compatibility.sql`, then `20261126143000_ofsocio_discover_events_profile.sql`. If the 14:30 migration was previously attempted and failed, run the compatibility migration first, then rerun the full 14:30 migration. This addresses the screenshot error about `events.starts_at` being absent.

### Verification
The navigation and notification JSX edits were statically checked. Run `npm install` and `npm run build` in `apps/web` locally, then test navigation while a search term is active, Explore Premium, notifications, and Events after the migrations are applied.
