# AGRIVA Easy Seller Onboarding 2.0

## Scope

The same four-step, mobile-first verification experience is used by all supported verification modules:

- Plant Market
- Marketplace
- Sell Harvest
- Transport
- Farm Management
- Employer

## Four steps

1. **Seller profile** — choose the seller category and, for Plant Market / Marketplace, Basic Seller or Verified Business Seller.
2. **Contact and location** — prefill account details where available; confirm the applicant name, phone, district, upazila and full address. Plant Market and Marketplace applications require SMS OTP verification of the exact contact phone.
3. **Activity details** — show only the fields relevant to the selected module. Optional experience and business-description fields remain optional unless the selected category requires them.
4. **Source, identity, evidence and consent** — declare the product / service source, provide NID front/back or an allowed alternative identity document, attach supporting evidence using camera, gallery or PDF, and accept the seller declaration.

## Seller levels

The Basic Seller and Verified Business Seller choice applies to Plant Market and Marketplace:

- **Basic Seller:** no Trade License is required merely to apply. Minimum identity evidence, valid contact details and Admin approval are still required before seller access is granted.
- **Verified Business Seller:** requires at least one applicable business/registration evidence item and Admin review.

This distinction does not waive identity verification or Admin approval.

## Drafts and evidence

- Draft form fields are stored server-side in `module_access_application_drafts`, scoped to the authenticated user with row-level security.
- Drafts do not store unsubmitted file bytes or public file URLs. Applicants are told to reselect files when resuming a draft.
- Evidence is stored in the private `identity-verification` bucket under applicant-owned paths.
- Upload limits are enforced by both the UI/API and the Storage policy: up to 20 evidence files, 10 MB per file and 50 MB per account. The private bucket, owner-scoped access and short-lived Admin signed URLs are retained.
- Applicants may attach additional evidence to an active application. The server checks ownership and the database appends paths through an authenticated owner-checked function.

## Application lifecycle

Applicants can view the current status and an event timeline. Admin can approve, reject or request corrections. A correction request includes a review note; the applicant edits and resubmits the same application rather than creating a duplicate. The lifecycle records submission, correction requested, resubmission, approval/rejection and later document additions.

## Production safety

The migrations in this feature branch are exercised against isolated CI Supabase instances only. Do not apply them to production or deploy the feature until CI, authenticated mobile browser E2E and migration checks pass and the owner explicitly approves production rollout.

Playwright's mobile viewport and file-input tests verify the mobile browser upload flow; they do not replace a physical Android/iOS camera hardware test.
