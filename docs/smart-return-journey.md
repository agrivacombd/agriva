# AGRIVA Smart Return Journey — Implementation Plan

## Goal

Extend the existing authentication return-path support across AGRIVA's protected user journeys without replacing the current Supabase authentication flow, changing existing route contracts, weakening role checks, or altering order/payment semantics.

## Repository findings (main branch audit)

The repository already contains a partial, security-conscious return-path implementation:

- `lib/auth/safe-next.ts` validates local same-origin paths and rejects protocol-relative paths, backslashes, control characters, and encoded slash/backslash/newline sequences.
- `app/login/page.tsx` reads `next`, resolves the destination through `getPostLoginRedirect`, and uses the same destination for email/password and phone/password login.
- `components/auth/SocialAuthButtons.tsx` forwards a safe `next` value to the OAuth callback.
- `app/auth/callback/route.ts` exchanges the OAuth code, checks the canonical `profiles.role`, and keeps the admin redirect separate.
- `app/signup/page.tsx` and `components/auth/SignupExperience.tsx` carry the requested destination through email and phone signup.
- `app/api/auth/post-login/route.ts` resolves the destination using the authenticated Supabase user and canonical profile role.
- Marketplace cart and checkout already have guest/cart-aware logic. Preserve it; do not introduce a parallel cart store.

This means the first task is integration coverage, not a replacement authentication system.

## Non-negotiable compatibility rules

1. Do not change existing public URLs, product slugs, database table names, RPC signatures, order states, payment flows, or user role meanings.
2. Keep `safeAuthNextPath` as the single path-validation boundary. Never redirect to a URL supplied by an untrusted client without validation.
3. Keep the server-verified `profiles.role` as the authority for admin routing. Do not trust role values in query strings, local storage, or user metadata.
4. Preserve existing email, phone/password, phone OTP, Google, and Facebook authentication methods.
5. Do not automatically place an order, submit a listing, send a quote, or charge a payment after login. Restore the page/state and require the user to confirm the final action.
6. Never store passwords, OTPs, payment credentials, or sensitive personal information in return state.
7. Use short-lived, versioned, user/session-bound state for draft form recovery. Prefer server-side storage for larger or sensitive drafts; browser storage is only for non-sensitive, temporary drafts.
8. Keep cache headers private/no-store on authenticated responses.

## Journey coverage matrix

| Journey | Expected behavior after authentication | State to preserve |
|---|---|---|
| Marketplace product detail → Buy Now | Return to the same product and continue the intended purchase step | Product slug/ID, selected variant, quantity |
| Add to Cart → Login | Return to the cart or source product; merge guest and account carts using the existing cart logic | Existing cart rows and quantities |
| Cart → Checkout → Login | Return to checkout | Server-backed cart; non-sensitive checkout draft fields only |
| Sell Harvest → Login | Return to the Sell Harvest form | Crop, variety, quantity, unit, price, district/upazila, availability, non-sensitive notes |
| Buyer Demand → Login | Return to the demand form or selected demand | Demand form draft and target demand ID |
| Custom/Bulk Order → Login | Return to the same RFQ/order form | Product/specification, quantity, unit, delivery area, non-sensitive notes |
| Marketplace seller application → Login | Return to the application form | Non-sensitive draft fields; uploaded files via existing upload flow |
| Plant seller/plant market → Login | Return to the selected plant/market action | Plant ID, quantity, selected action |
| Farm creation/management → Login | Return to the same farm workflow | Farm/crop draft fields |
| Job application → Login | Return to the same job and application step | Job ID and non-sensitive application draft |
| Learning/save/favorite actions → Login | Return to the same lesson/resource | Resource ID and intended action |

## Implementation design

### A. Keep the existing URL contract

Use the existing `/login?next=<local-path>` and `/signup?next=<local-path>` pattern. Build links with `URLSearchParams` (or an equivalent helper) so nested query strings are encoded correctly. Do not add a second competing `return_url` contract.

### B. Add a small shared intent helper

Create a reusable helper around the current `safeAuthNextPath` for:
- creating a login/signup URL for a protected action;
- encoding a small, allow-listed action intent;
- validating and restoring the intent after login.

The helper must not accept arbitrary external URLs or arbitrary serialized objects. Define explicit schemas per journey.

### C. Integrate protected actions at their source

Audit each protected CTA/form submission and pass the exact local destination and action intent to Login/Signup. Avoid global redirects from every anonymous page; public browsing should remain public.

### D. Draft preservation

- Marketplace: rely on the existing guest/account cart implementation; do not copy cart state into query parameters.
- Forms: save only non-sensitive draft data, with a schema version, timestamp, expiry, and session/user binding. Restore only on the matching form and clear after successful submission or explicit discard.
- Uploaded media: preserve existing upload IDs/storage workflow; do not serialize file contents into local storage or URLs.

### E. Role and permission handling

Return the user to the requested page only after authentication. The target page/API must still enforce authorization. A return URL is navigation intent, not permission. If the user's role does not permit the requested action, show the existing access/request flow rather than bypassing it.

### F. Attribution and analytics

Preserve existing UTM/referral attribution and existing GA/Meta event contracts. Do not put phone, email, name, address, or other personal information in analytics payloads. Record only allow-listed event names and journey categories.

## Required regression tests

### Authentication
- Email/password login with valid local `next`.
- Phone/password login with valid local `next`.
- Phone OTP login and signup with valid local `next`.
- Email signup confirmation callback with valid local `next`.
- Google/Facebook OAuth callback with valid local `next`.
- Missing/invalid `next` falls back to the existing safe default.
- Reject `//evil.example`, absolute external URLs, backslashes, control characters, encoded separators, and malformed values.
- Admin users still land in `/admin` according to the canonical profile role.
- Password recovery still lands on `/reset-password`.

### Commerce
- Anonymous visitor can browse public product pages.
- Buy Now returns to the same product and quantity after login.
- Guest cart remains intact and merges according to the existing cart behavior.
- Checkout reloads the server-backed cart and revalidates stock/prices.
- No duplicate order is created by refresh/back/forward or a repeated callback.
- No payment or order submission is triggered without explicit confirmation.

### Marketplace and forms
- Sell Harvest draft survives login and is cleared only after successful submission or explicit discard.
- Buyer Demand and Custom/Bulk Order drafts restore to the correct form.
- Unauthorized users cannot submit seller-only or role-restricted actions by editing the return path.
- Existing validation, consent, moderation, and publication rules remain unchanged.

### General
- Desktop and mobile navigation.
- Refresh during login and callback.
- Expired draft handling.
- Logout clears pending intent.
- No sensitive form data appears in URLs, logs, analytics, or shared-device persistent storage.

## Rollout strategy

1. Land helper/tests first; do not change existing authentication providers.
2. Integrate one P0 journey at a time: product Buy Now, cart/checkout, Sell Harvest.
3. Run the relevant existing smoke tests, lint, and production build.
4. Add Buyer Demand and Custom/Bulk Order, then other role-based journeys.
5. Deploy behind a feature flag or limited rollout if the existing deployment supports it.
6. Monitor login completion, return success, abandoned checkout, and form-resume events before broad enablement.

## Acceptance criteria

- Existing authentication methods and role routing continue to work.
- Every integrated protected action returns to the correct local AGRIVA page.
- The requested action is resumed only when safe and never auto-submitted.
- Cart, checkout, seller consent, form validation, and payment rules remain authoritative.
- All security and regression tests above pass before production rollout.

## Implementation status (feature branch)

Implemented on `feature/smart-return-journey` and submitted in PR #529:

- **Existing marketplace product add-to-cart:** retains the current `addToCart` + `qty` intent and existing login modal flow.
- **Sell Harvest:** unauthenticated create-listing actions return to `/sell-harvest?intent=create`; after a verified login the listing form opens automatically. No form values or uploaded files are serialized or persisted before authentication.
- **Buyer Demand Board:** create-demand returns to `/buyer-demands?intent=create`; responding returns to `/buyer-demands?respond=<demand-id>`; the matching form is reopened after login. No contact numbers or draft PII are placed in the URL.
- **Plant Market:** add-to-cart and Buy Now retain the product page, selected quantity and action. After login the add-to-cart request is retried once; Buy Now then opens the existing cart-based checkout. The order is never submitted automatically.
- **Plant Market cart and checkout:** unauthenticated visitors receive Login and Signup links that return to the exact route.
- **Custom Order:** the existing repeat-request identifier is retained through both Login and Signup; order comparison/detail pages and quote-selection actions return to the exact request after re-authentication.
- **Job application:** the existing exact job application return path is retained.
- **Farmer and reseller dashboards:** unauthenticated entry now returns to the exact requested role dashboard or farmer orders page; existing canonical role and membership checks remain unchanged.
- **Central auth:** existing email, phone, OTP and OAuth return-path validation and canonical admin role routing remain in place.

The first implementation deliberately does not persist free-form form data, uploaded files, phone numbers, addresses, passwords, OTPs, or payment data across an expired session. Protected creation forms are entered after authentication. If a session expires while a form is already being completed, the user may need to re-enter that form; adding short-lived, server-side draft storage is a separate follow-up requiring its own retention and privacy design.

## Validation status

- Vercel preview build for the current feature-branch head: **READY**.
- Preview smoke requests for homepage, Sell Harvest, Buyer Demand, Custom Order, Plant Market cart and Plant Market checkout: **HTTP 200**.
- Anonymous Plant Market cart/checkout responses and return-path links: verified in rendered HTML.
- GitHub Actions regression and integration checks: run from PR #529; merge only after required checks complete successfully.

No production deployment is claimed by this document until the reviewed PR is merged and the resulting production deployment reaches `READY`.
