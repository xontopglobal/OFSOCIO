# Ofsocio mobile full correction v7

This update addresses the mobile screenshots supplied for the deployed member app. It is a coordinated responsive layout pass, not a one-screen styling patch.

## Mobile corrections
- Rebuilds the phone header as a compact three-column layout: brand, flexible search, and a fixed-width create action. The create action becomes a clear plus button on narrow screens instead of clipping its label.
- Applies consistent viewport sizing and prevents the workspace/main column from creating horizontal overflow.
- Adds bottom safe-area spacing so the fixed five-item mobile navigation no longer covers feed, message, or footer content.
- Moves the More button and its menu clear of the bottom navigation; the menu is scrollable and has touch-sized controls.
- Makes the Home heading, stories, post composer, action row, and post media fit phone width. Story names remain on one line.
- Redesigns the Messages heading and New message action for mobile; username search and Find member controls use the full available width.
- Stacks the conversation list and chat thread on mobile, improves empty-state contrast, and gives the composer a full-width message field and send action.
- Preserves the dedicated lavender Reels canvas while preventing it from overflowing the viewport.
- Stacks the company footer and keeps address text readable on small screens.
- Adds CSS selectors for common Netlify deploy-badge elements so they do not cover mobile controls when present in the page DOM.

## Important deployment note
The “Powered by Netlify” item in the screenshots does not appear in the uploaded app source. If Netlify injects it as an external overlay/iframe, the app stylesheet cannot reliably remove that external element; disable the deploy badge/overlay in the Netlify deployment settings or browser integration.

## Verification
The responsive stylesheet is loaded after the existing theme so its narrow-screen rules take precedence. Please run `npm install` and `npm run build` inside `apps/web`, then verify at phone widths around 360px and 390px before deploying. This source package has not been verified against the live Netlify deployment.
