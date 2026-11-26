# Ofsocio full UI correction — v4

## Member navigation
- Removed the `For you` sidebar item.
- Kept `YOUR SPACE` as the sole section caption above Discover, Circles, Reels and Messages.
- The home/feed remains available by selecting the Ofsocio wordmark and is titled `Your Space`.

## Branding and contrast
- SOCIAL, BUSINESS and COMMERCE now use distinct coordinated colors.
- About profile details are populated in a structured layout and use white text on an intentional navy panel.
- The business owner workspace uses high-contrast white text and dark input surfaces.

## Reels
- Added a distinctive indigo treatment to the Reels navigation item, creation panel and Reel cards.

## Business profile editing
- Added `Edit business profile` directly beside the existing Publish Business action in the business owner workspace.
- The action opens the existing saved-business editor and updates the selected saved record (the existing owner-scoped update flow), rather than creating a duplicate.
- Existing edit action on the `Your business pages` cards remains.

## Source integrity
- Checked all relative imports in `apps/web/src`; no unresolved relative imports were found in this archive.
- The previously shown `./LiveEventsActivities` missing import is not present in this uploaded source. The current `SocialShell.jsx` imports the existing `EventsLiveView.jsx`.
- Production build could not be completed in the packaging environment because dependency installation timed out and Vite was unavailable. Run `npm install` and `npm run build` locally in `apps/web` to verify against your local environment.
