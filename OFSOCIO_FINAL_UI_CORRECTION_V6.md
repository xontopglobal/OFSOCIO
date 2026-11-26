# Ofsocio full UI correction v6

This update is a coordinated source correction based on the v5-complete project and the screenshots supplied for review.

## Applied
- Removed the QR Code header action and its modal/image/copy-link UI completely from the member app.
- Kept the main member navigation under **YOUR SPACE** and removed the obsolete **For you** navigation/filter label.
- Set the Social / Business / Commerce brand descriptors to three distinct high-contrast colors.
- Corrected membership plan card layout so the plan description, price, benefits, and action button use the full card width and never collapse into the narrow icon column.
- Added responsive membership detail columns and mobile stacking.
- Styled the actual `LiveMessagesView` markup with a balanced conversation list and chat panel, a full-width composer, readable empty states, and clear disabled button states.
- Improved story upload controls and profile About detail alignment; About panel uses white text on its dark gradient surface.
- Gave Reels a distinct lavender/indigo page canvas while keeping reel cards white and text readable.
- Kept the existing saved-business edit workflow and owner-scoped update. Business cards retain **Edit business profile** and **Publish business** / **Unpublish business** actions.

## Validation
- QR-code UI reference scan: clean in `apps/web/src`.
- Confirmed no visible `For you` navigation label remains; incidental prose such as “for your region” is not a navigation label.
- Checked JSON/package metadata and CSS delimiter balance.
- A production Vite build could not be completed in this environment: dependency installation timed out and the extracted install did not contain the Vite executable. Run `npm install` and `npm run build` locally before deployment.
