# Ofsocio total UI/UX correction

This package is based on the uploaded `Mavora-repair-ofsocio-0.4.2-support.zip` source and applies a coordinated member-app visual correction.

## Member app changes
- Adds a unified professional light theme with white surfaces, neutral canvas, readable text, accessible form controls, consistent borders, and restrained blue actions.
- Improves sidebar, top bar, cards, profile rail, and responsive spacing.
- FAQ uses a wider two-column help layout and hides the squeezed profile rail.
- Business and Reels use the available workspace width and cleaner presentation.
- Removes the embedded member-app admin dashboard/staff overview and staff dashboard navigation. Member Customer Service remains in member mode for member tickets/help.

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
