# Unified Account Phone Verification

## Status

Implementation is staged in PR #435 on top of seller SMS PR #433 and buyer SMS PR #428. This document describes the current implementation boundary and the next rollout phases.

## Product principles

1. Keep browsing, search, product pages and cart available without phone verification.
2. Do not require a phone number during Google, Facebook or Email/Password registration.
3. Require an Auth-confirmed phone before placing Marketplace or Plant Market orders.
4. Send Buyer order-confirmation SMS to the Buyer's verified Account phone. The delivery recipient phone may be different and remains a delivery contact field.
5. Require a verified Account phone before a new Marketplace/Plant Market seller application or new product creation.
6. Never automatically merge Auth accounts because email or phone strings happen to match.
7. Never expose private Seller phone numbers in public product data or Buyer API responses.

## Identity model

- Supabase Auth remains the source of truth for identity.
- Google, Facebook, Email/Password and Phone identities belong to one Auth user when explicitly linked.
- Existing signed-in users add or change a phone with `auth.updateUser({ phone })`.
- The phone-change challenge is verified with `auth.verifyOtp({ phone, token, type: "phone_change" })`.
- A phone is trusted only when Auth returns both `phone` and `phone_confirmed_at`.
- Bangladesh phone values are normalized to E.164 (`+8801XXXXXXXXX`) at the application boundary.
- If a phone is already attached to another Auth user, linking fails safely; the user must sign into that existing account. AGRIVA does not merge accounts automatically.
- Anonymous Quick Checkout can be upgraded to a phone-linked Auth identity by phone verification. The user can set a password later if they want to use Phone + Password login; Google/Facebook login remains available when linked.

## Buyer flow

1. Anonymous browsing and cart remain available.
2. At checkout, the user must have a verified Auth phone.
3. If missing, route to `/account/phone?next=...` and preserve the cart/return destination.
4. The delivery contact phone is validated as a Bangladesh mobile number, but it may differ from the Account phone.
5. Buyer confirmation SMS is sent to the Auth-confirmed Account phone, not an unverified delivery contact.
6. No new OTP is required for each order while the Auth phone remains confirmed.

## Seller flow

1. Seller application requires a verified Auth phone.
2. Application contact phone must match the verified Auth phone.
3. New Marketplace and Plant Market product creation requires a verified Auth phone.
4. Dashboard and seller onboarding show a persistent reminder when a seller/applicant has no verified phone.
5. Seller order SMS recipient is resolved server-side through Supabase Auth Admin and sent only when the seller has an Auth-confirmed phone.
6. Existing Seller listings are not deleted or mass-disabled by this first phase. A rollout/grace-period policy for blocking orders to legacy sellers without verified phones must be decided and activated separately. Until then, unverified legacy sellers do not receive seller SMS; existing in-app/order-management visibility remains the fallback.

## Notification recipient rules

- Buyer: only the Buyer Auth-confirmed Account phone.
- Seller: only the Seller Auth-confirmed Account phone.
- Marketplace cart: one notification per relevant seller, containing only that seller's purchased product lines.
- Plant Market: only the seller attached to each persisted order.
- Admin, unrelated sellers and other users are not SMS recipients.
- SMS failure must never roll back a successfully created order.

## Security

- Cost-conscious authentication policy: OTP is used for phone signup/initial phone linking and password reset. Routine phone login uses Phone + Password; Email/Password, Google and Facebook login remain available. Changing a linked phone requires a fresh phone-change OTP.
- OTP lifecycle, expiry and provider rate limits are delegated to Supabase Auth; client-side cooldown is only a usability layer.
- OTP values are never stored or logged by AGRIVA application code.
- Server routes use `auth.getUser()` and check `phone_confirmed_at`; they do not trust client-supplied verification flags.
- Seller recipient lookup uses the server-only service role and Auth Admin. The editable `profiles.phone` field is not a verification source.
- Service-role credentials and SMS API credentials remain server-only.
- Account linking requires an authenticated session and Supabase Auth verification; no email/phone-only account merge. Phone + Password login is available through the existing PhonePasswordAuth flow.
- Phone number change keeps the old confirmed number active until the new phone-change challenge succeeds.

## Provider boundary

- Account phone OTP uses the SMS provider configured for Supabase Auth.
- One9 remains the transactional order-confirmation SMS gateway.
- These are separate provider responsibilities. Production rollout must verify the linked Supabase project's Auth SMS provider, sender, limits and cost before enabling the new flow.
- No Auth provider settings, production secrets or production database were changed in this PR.

## Follow-up phases

1. Confirm Supabase Auth SMS provider settings and test phone-change OTP with a dedicated test account.
2. Add an explicit, time-boxed grace period for existing sellers and then enforce verified phone before new orders can be placed with those sellers.
3. Move outbox enqueue into the checkout SQL transactions to close the post-commit enqueue gap, and add dead-letter monitoring plus an admin retry view.
4. Add Admin retry controls for dead-letter events with an audited action trail; the current Admin queue page is read-only and hides recipient phone/user identity.
5. Add a separate verified alternate delivery-contact flow only if business requirements need SMS to the delivery recipient instead of the Account owner.

## Rollout safety

- Keep production untouched until CI passes and Supabase Auth SMS provider configuration is verified.
- Deploy behind a controlled rollout/feature flag if the production environment needs staged activation.
- Monitor OTP delivery failures, buyer checkout conversion, seller verification completion and SMS spend.
- Roll back application enforcement without deleting accounts, orders, seller listings or payment ledger records.
