# OFSOCIO TECHNOLOGY — Product and UX direction

## Product promise

Ofsocio is an integrated social, professional, business and commerce network. It should feel welcoming for everyday members, credible for professionals, useful for businesses and discoverable for communities. It should not be a clone of any one platform.

## Product patterns to learn from (not copy)

- Facebook-style community utility: feed, groups, events, sharing and community conversations.
- X-style immediacy: concise updates, topics and live conversation discovery.
- LinkedIn-style professional utility: complete professional profiles, credible business pages, company discovery and opportunity-oriented networking.
- Ofsocio's own differentiator: member identity, business presence, private business files, product/service discovery, verified business status and creator/business promotion in one coherent account.

Use familiar interaction patterns so users do not have to relearn navigation, but retain Ofsocio's own typography, color, content hierarchy and brand assets.

## Member information architecture

### Primary destinations

1. **Home / For you** — posts, stories, reactions, comments and share actions.
2. **Discover** — member search, business directory, communities, events and live rooms.
3. **Circles** — following, followers and follow requests.
4. **Messages** — private conversations and message requests.
5. **Create** — post, story and reel chooser.

### Secondary destinations

- Groups / communities
- Events and RSVP
- Live rooms and broadcasts
- Business pages and business files
- Products and services / commerce
- Profile and account settings
- Membership and plan benefits
- Verification / KYC
- Help, support tickets and ticket history
- Privacy and security centres

On desktop, use a persistent left navigation, a compact top search/action bar, a focused center workspace and a contextual right rail. On mobile, keep a five-item bottom navigation and place less-frequent destinations in a clearly labeled More menu. Do not let every feature become a top-level tab.

## Visual design system

- White surfaces on a soft neutral background; restrained Ofsocio blue for primary actions and teal as a secondary accent.
- Strong contrast for headings, body copy, labels, placeholder text and disabled states. Avoid low-opacity text and text shadows that make copy look ghosted.
- Body text around 15–16 px on desktop; labels and secondary text should remain comfortably readable and never be the same faint color as the background.
- Consistent card radius, borders, spacing, form heights, focus rings and button states.
- Responsive layouts that collapse gracefully without squeezing content into narrow columns.
- Clear empty, loading, success, error and permission states. Every interactive control must have a real action or be explicitly labeled unavailable.
- Avoid fake counts, fake members, fake notifications, decorative security switches and demo support actions in production.

## Profile and identity

- Public profile: display name, username, bio, avatar, cover, public posts and chosen public profile attributes.
- Private account details: auth email, phone number and date of birth. These must not be selected by public profile queries or rendered in public profile cards.
- Email changes must use Supabase Auth confirmation. Phone verification must use an OTP/auth provider workflow; storing a contact number alone must not be presented as verified.
- Date of birth is private by default. Add consent, retention and age-policy decisions before using it for eligibility or recommendations.
- Verification must clearly distinguish submitted, pending, verified, rejected and unavailable states. Never show a verified badge before provider/backend confirmation.

## Business profile and commerce

A business page should include name, category/type, registered or unregistered status, registration number when applicable, business description, contact email, phone, website/external link, address/location, logo/cover, products/services, private files, external/member sharing, publication status and promotion tools.

- Drafts are private until published.
- Business documents stay in private storage with owner and authorized staff access; use signed URLs and audit access.
- Registered status is a claim until the KYC/business verification process confirms it.
- Boosts/ads require campaign creation, budget validation, payment verification, policy review and staff approval before delivery.
- Premium/Business plan benefits must be defined per package, eligibility, limits and renewal status. Do not display benefits that the backend does not enforce.

## Events and Live

- Events: publish event details, time zone-aware date/time, location or online venue, optional external registration link and member RSVP.
- Live: discover scheduled/live rooms and link to the host's stream provider. Native video broadcasting requires a selected streaming provider, host controls, moderation, reporting, recording/retention decisions and reliable real-time infrastructure. Until that integration is complete, clearly disclose that Ofsocio schedules and lists the room while the video is hosted externally.

## Separate staff applications

Keep three applications and their permissions separate:

- `apps/web`: member experience only.
- `apps/support`: customer-service/staff ticket queue, member support history, limited account assistance and escalation.
- `apps/admin`: platform administration, role/permission management, moderation, KYC/business review, audit, analytics, event/live moderation, ad review and billing operations.

The member app may submit and track its own support cases. It must not expose staff queue, staff overview, admin reports or privileged controls. Staff UI checks are not security: every privileged action must be checked by server/API and Supabase RLS/RPC, with audit logs.

## Delivery sequence

### P0 — Fix data integrity and member trust
- Apply the missing business/profile schema migrations.
- Repair business type mismatch and ensure existing business records remain intact.
- Profile contact details and private account data.
- Real Discover member search and follow/request flow.
- Events and RSVP; Live room directory/scheduling with explicit external-stream disclosure.
- Remove demo support interactions and fake states; preserve member ticket creation/history.

### P1 — Complete core social utility
- Reliable posts, media, comments, reactions, sharing, stories and reels.
- Search across people, businesses, groups and content.
- Notifications and message requests with real unread state.
- Group discovery, join requests, owner moderation and reporting.

### P2 — Business and commerce
- Business page editing, private files, catalog/products/services, contact and share controls.
- Verified business workflow and business-specific package entitlements.
- Ad campaign, budget, payment, review and delivery lifecycle.

### P3 — Scale and trust
- Admin analytics, moderation queue, audit trails, KYC provider, fraud/risk review, event/live moderation, accessibility testing, performance and mobile app parity.

## Acceptance rule

A feature is complete only when the user can reach it, understand it, complete its workflow, receive a truthful success/error result, and the backend enforces the same permissions the UI presents. A visually attractive placeholder is not a completed feature.
