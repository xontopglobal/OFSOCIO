# Ofsocio 18+ registration and UX safeguards

## Minimum age

- New Ofsocio accounts must be created by people aged 18 or older.
- Member web and mobile registration collect a date of birth and validate the age before sending a signup request.
- Signup sends `date_of_birth` in Supabase Auth user metadata. The existing new-user bootstrap is updated to mark `age_assurance` as `eligible` with method `self_declared_dob`, so new eligible members are not left pending and blocked from core social actions.
- The migration `supabase/migrations/20261126150000_ofsocio_minimum_age_18.sql` installs a `BEFORE INSERT` trigger on `auth.users` that rejects missing, malformed, future, or under-18 dates. This is the enforcement boundary; frontend validation is only for usability.
- Date of birth is stored in the existing private `profiles.date_of_birth` field and Auth metadata; public profile queries must not select or render it. The migration also prevents a member from changing the private DOB to an under-18 date or clearing a previously set DOB.
- New Google OAuth registrations without DOB are rejected by the database age guard. The member UI presents Google as a sign-in path; new accounts should use email or phone registration and complete the age check.

## Apply the migration

After reviewing the migration, apply it to the correct Supabase project using the project's migration workflow or Supabase SQL Editor. Do not apply it to production until the project is backed up and the signup flow has been tested in a staging project.

## UX and reliability changes

- Added an explicit 18+ date-of-birth field to web and mobile signup.
- Added accessible labels, high-contrast date input styling, focus indicators, responsive auth card spacing, reduced-motion support and disabled/loading button states.
- Added local age-validation unit tests: `cd apps/web; npm run test:age`.
- Prevented duplicate phone OTP, OTP verification, Google sign-in and sign-out requests while the auth action is already busy.
- The age helper rejects impossible dates and calculates the 18th birthday accurately.

## Verification before release

Run from the repository root:

```powershell
cd apps\web
npm install
npm run test:age
npm run build
```

Then test in Supabase staging:
1. Signup with a date that makes the user 17 — must be rejected.
2. Signup on the exact 18th birthday — must be accepted.
3. Signup with a future or invalid date — must be rejected.
4. Attempt direct Supabase signup without DOB metadata — must be rejected by the trigger.
5. Verify email confirmation and phone OTP still work.
6. Verify the DOB is not returned by public profile queries.

A guarantee of “zero bugs” or “no delays” cannot be made without running the complete app against the actual Supabase project, storage, auth providers and hosting environment. This package adds focused safeguards and tests; perform the full staging checklist before production deployment.

## Profile cover photo

- `LiveProfileView` now shows a cover upload/change control in the banner.
- JPG, PNG and WebP images up to 5 MB are accepted.
- Cover files use the existing private `avatars` bucket and owner-folder storage policy; the profile table stores only the owner's storage path.
- Apply `supabase/migrations/20261126152000_profile_cover_upload.sql` after the age migration.

- Profile loads a bounded recent post/story window, signs media in small concurrency batches, and requests exact follower/following/post counts separately to avoid fetching unbounded history just to render the summary.
- Member activity feedback no longer exposes a `Backend notice:` prefix; it is presented as a clean status toast.

**Age assurance limitation:** this implements a self-declared date-of-birth gate. It is not government-ID or third-party age verification; `verified_at` remains null. If Ofsocio needs stronger assurance for legal or policy reasons, integrate an age-verification provider and keep unverified accounts restricted until provider confirmation.

## Latest page design and Promote update
- Added page-specific surfaces and accent treatments for Home, Discover, Circles, Reels, Messages, Groups, Events, Live, Business, Membership, Profile, Support, FAQ, Privacy, Security, KYC and Premium. The homepage has a distinct dark-gradient hero, refined feed surface and responsive layout. Page entrance motion respects `prefers-reduced-motion`.
- Membership cards use centered content with high-contrast white text on dark cards. The promotion panel also uses white text on a dark background, with light form fields for readability.
- The Business page now includes a Promote request form for a product or service, objective, budget, currency, audience and 1/3/7/14/30-day duration. Requests insert into `public.ad_campaigns` with `pending_review` status and show in the member's promotion-request history.
- Added migration `20261126165000_ofsocio_promote_campaign_details.sql` for campaign objective, audience, duration and provisional reach estimate fields. Apply this migration in Supabase before submitting a campaign.
- Reach preview uses provisional sample CPM values (NGN 2,500 / USD 2.50 / GBP 2.00 / EUR 2.30 per 1,000 impressions) and a frequency range to estimate people reached. These are not live auction rates or guaranteed unique reach; staff should configure/validate actual rates before production ads.
- Promotion review is submitted to the existing pending-review queue. The full staff/admin campaign review UI, payment verification, delivery pacing, reporting/actual reach and final activation are still separate integration work and must not be represented as live until connected.
