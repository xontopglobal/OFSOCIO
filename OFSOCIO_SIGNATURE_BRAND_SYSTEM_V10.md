# Ofsocio Signature Brand System v10

## Brand position
Ofsocio is a distinct social, professional and commerce network. It should feel like a connected workspace for people, communities and businesses—not a visual copy of Facebook or another platform.

## Signature visual language
- White and soft-neutral surfaces for clarity.
- A proprietary indigo-to-teal wordmark treatment.
- Indigo for primary actions and active navigation.
- Teal for community/live signals and business utility.
- Restrained warm-gold accent for commerce.
- Fine borders, soft shadows, rounded but disciplined cards.
- Clear information hierarchy and generous mobile spacing.

## What this update changes
- Adds `apps/web/src/ofsocio-signature-brand-v10.css`.
- Loads it after the existing member UI styles so it can establish the new brand layer.
- Refines logo/tagline colors, navigation states, search focus, primary buttons, cards, story controls and mobile navigation.
- Keeps existing page structure, features, data access, authentication and API behavior unchanged.

## Design rule
Use familiar interaction patterns where they help usability, but do not copy another platform's exact header, tab order, iconography, card composition, labels or branding. Ofsocio's own differentiators remain member identity, Circles, professional/business presence, private business files, verified business status and product/service discovery.

## Verification
Run `npm install` and `npm run build` in `apps/web` on the development machine. Then check desktop and mobile widths, focus states, active navigation, business dashboard, member feed and account pages. This visual layer does not claim to fix backend or browser-console errors.
