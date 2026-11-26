# Ofsocio member-app UI/UX correction — November 26, 2026

This package builds on the complete Ofsocio project and keeps the member app, admin dashboard, and customer-service/staff portal as separate applications.

## Corrections in this update

- Removed the nested input border inside the global search field. The search is now one single field with one outer border.
- Changed the header action from an immediate `Create post` navigation to a `Create` content chooser.
- Added three content choices: Post, Story, and Reel.
- Post opens the existing post composer.
- Story navigates to the member profile and scrolls to the existing story upload composer. The story upload continues to use the existing story media workflow and 24-hour expiry.
- Reel opens the actual existing Reels component and its create form, rather than the previous placeholder message.
- The Reels component remains connected to the existing media service, signed video playback, and publish/delete workflow.
- Added responsive styles for the content chooser and single-container search field.

## Separate applications preserved

- `apps/web` — member application
- `apps/admin` — admin dashboard
- `apps/support` — staff/customer-service portal

No admin or staff dashboard is embedded into the member app by this change.

## Local run

From the project root:

```powershell
cd apps\web
npm install
npm run dev
```

Configure `apps/web/.env` with the Supabase URL and public/anon key as documented in `apps/web/.env.example`. Admin and support have their own environment files and remain separate apps.

## Validation

The modified JSX files were syntax-transpiled successfully with the installed TypeScript JSX parser. A full Vite production build could not be run in this environment because dependency installation timed out. Run `npm install` and `npm run build` locally before deployment.


## Product experience update
- Added Discover as a first-class member destination, including real member search and follow/request actions.
- Added Events and Live destinations; Events support publish/RSVP, Live supports scheduling and external stream links with clear provider disclosure.
- Profile now has private account details for email, phone and date of birth; email changes use Supabase Auth confirmation.
- Added high-contrast layouts for Discover, Events, Live and profile account details.
- Product strategy, future IA and separate staff/admin portal boundaries are documented in `OFSOCIO_PRODUCT_DIRECTION.md`.


## Final brand and page styling polish
- Updated the left sidebar and mobile wordmark to the Ofsocio brown-to-purple-to-blue gradient.
- Added the official member-app footer with 200C Aba Owerri Road, Aba, Abia State, Nigeria 450272 and “Developed by Ofsocio Technology”.
- Member username lookup fields now switch to a high-contrast blue surface with white typed text on focus.
- Membership has a dedicated blue-violet premium hero and elevated plan cards; plan data and checkout handlers are unchanged.
- FAQ intro copy is larger and presented on a soft blue-lavender surface; FAQ supporting text has improved readability.
- Admin and staff portals remain separate applications.


## 18+ registration and responsive auth polish
- Added a required date-of-birth field to web and mobile account creation with 18+ validation.
- Added a Supabase `auth.users` insert trigger migration to enforce the minimum age server-side.
- Added age eligibility tests and improved accessible auth form focus, contrast and mobile layout.
- See `OFSOCIO_18_PLUS_AND_PERFORMANCE_NOTES.md` for migration and staging verification steps.

- Added a profile cover-photo upload/change control on the cover banner, using the existing private avatar storage and owner-folder permissions. The database migration adds a validated `cover_url` path.

- Removed the technical `Backend notice:` prefix from member-facing activity feedback; the member app now presents a clean accessible status toast instead of a backend-labeled notice.
- Profile now displays exact follower/following/post counts and limits recent content/media-signing work to bounded batches to reduce initial load pressure.
