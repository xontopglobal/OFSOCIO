# Ofsocio Pro Studio and growth workspace update

This update adds a Pro Studio creator-content workspace and expands the Business dashboard with a Promote workspace.

## Member-facing naming
- The account navigation uses **Upgrade** instead of Membership.
- The creator plan is presented as **Ofsocio Pro**. The internal plan code remains `premium` to preserve existing billing/catalog compatibility.
- The business plan remains `business_pro`.

## Promote and advertising
- Business owners can submit product/service campaigns with an optional destination URL.
- Existing campaign workflow remains `pending_review`; this does not activate ad delivery.
- Payment verification, staff approval, ad delivery and live reach reporting must be connected before ads can run.

## Ofsocio Pro Studio
- Supports exclusive posts, tutorials, resources/templates, behind-the-scenes content and premium member offers.
- Supports a teaser, body and optional HTTPS resource link.
- Creators can save drafts or publish content for eligible active paid members.
- Content is attached to its owner account and protected by Supabase RLS.
- Published premium content is readable only by the owner or members with a current premium/business-pro entitlement.

## Required Supabase migration
Apply `supabase/migrations/20261127193000_ofsocio_pro_creator_content.sql` in Supabase SQL Editor before testing Premium Studio. It creates a new table and policies; it does not modify existing posts, profiles, businesses, campaigns or subscriptions.

## Important
The UI checks the current `user_entitlements` rows. Production access also depends on the subscription lifecycle maintaining current entitlements. Do not manually grant premium access by changing frontend state. The campaign system remains review-only until the payment and staff approval workflow is integrated.
