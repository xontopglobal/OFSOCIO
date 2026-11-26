# Ofsocio UI refinement and saved-business editing

Applied to the latest uploaded Ofsocio source archive.

## UI changes
- Removed the floating cover-photo overlay and placed a visible `Add cover` / `Change cover` control with profile actions.
- Removed the `Your account` subtitle from the sidebar account chip; the member username remains.
- Refined the profile cover and action controls for a light, readable appearance.
- Adjusted Circles tabs, member rows, empty state, and container styling for better contrast and less visual bulk.
- Refined Reels cards and upload form, including a constrained video area and consistent light surfaces.
- Reworked Messages layout with a compact conversation list, a light chat surface, readable message bubbles, and responsive stacking on smaller screens.
- Added page-specific width rules to avoid oversized, stretched messaging and Circles containers.

## Saved business editing
- Added an explicit `Edit saved business` action to the member's `Your business pages` cards.
- Selecting it loads that business's saved details into the business form.
- The form changes to `Edit [business name]` and offers `Save business changes` and `Cancel edit`.
- Saving updates the existing business row, rather than inserting a duplicate, and scopes the update by both business ID and the signed-in owner ID.
- The existing business publication status is preserved while editing.

## Notes
- Existing migrations and business ownership policies are reused; no duplicate migration was added.
- This package is a source update. It still needs to be installed and run in the user's local VS Code environment for final visual verification and build validation.
- Do not place service-role keys or OpenAI keys in frontend Vite environment variables.
