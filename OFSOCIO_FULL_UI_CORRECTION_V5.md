# Ofsocio full UI correction v5 — consolidated member experience

This update is based on `Ofsocio-full-ui-correction-v4.zip` and replaces the prior layered page-style overrides with a single consolidated page-system section.

## Completed source corrections
- Replaced the home feed labels `YOUR FEED` / `From your circles` with the single consistent `YOUR SPACE` / `Your space` identity and removed the duplicate context pill.
- Removed the remaining `For you` group filter wording; it now reads `All groups` and keeps the same all-groups filter behavior. The sidebar section remains `YOUR SPACE` with Discover, Circles, Reels and Messages.
- Kept SOCIAL, BUSINESS and COMMERCE as three distinct, high-contrast brand colors.
- Set the profile About panel and business owner workspace to intentional dark surfaces with white text; inputs remain white with dark text for readability.
- Gave Reels a distinct indigo/lavender page background, with white reel cards and readable dark text. Video stage remains dark for video contrast.
- Added `Edit business profile` and `Publish business` / `Unpublish business` directly to each owner's business card, in addition to the existing edit and publish actions in the business workspace. Editing continues to update the owner-scoped saved record rather than creating a duplicate.

## Verification
- Relative-import scan and JSON/source checks should be run after install.
- The sandbox dependency installation timed out, so Vite production build could not be rerun here. The previous v4 archive's local build succeeded, but this v5 source needs local `npm install` and `npm run build` confirmation before deployment.

## Local verification (Windows PowerShell)
From the project root:

```powershell
npm install
npm run build
```

Then start the member app and verify Home, Reels, Profile > About, and Business. Do not push until the visual checks pass.
