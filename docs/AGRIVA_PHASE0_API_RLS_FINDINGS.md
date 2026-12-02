# AGRIVA Phase 0 — API, server action and RLS findings

**Status:** Static source review against `main`; not a live Supabase audit.  
**Reviewed:** 2026-12-03  
**No production changes or migrations performed.**

## API and server-action inventory

The App Router tree contains 46 API route files. The role-sensitive routes and actions inspected in detail include:

- `app/api/identity/applications/route.ts`
- `app/api/admin/seller-permissions/[market]/route.ts`
- `app/api/admin/seller-permissions/[market]/[userId]/route.ts`
- `app/api/seller/products/route.ts`
- `app/api/plant-seller/products/route.ts`
- `app/api/farmer/products/route.ts`
- `app/api/reseller/links/route.ts`
- `app/jobs/post/actions.ts`
- `app/jobs/[slug]/apply/actions.ts`
- `components/transport/TransportBooking.tsx` (direct authenticated Supabase browser operations; not a server action)
- `app/dashboard/page.tsx` and `app/dashboard/farmer/page.tsx`

This list is the focused role-sensitive subset, not a claim that all 46 APIs have been manually reviewed line-by-line.

## Authorization findings by role / journey

### Farmer and harvest selling

- `/api/farmer/products` is intentionally retired with HTTP 410 and points farmers to `/sell-harvest`.
- Harvest listings use `harvest_listings.owner_id`; authenticated inserts are constrained to the current user. Owners can manage status; public read is limited to available listings.
- The later harvest migrations intentionally changed the workflow from pending/admin approval to immediate publication. The trigger sets non-admin submissions to approved; phone is removed unless the user opted into public contact.
- `20261030120000_harvest_direct_posting.sql` explicitly says harvest sellers do not need a separate identity approval grant.
- **Open policy/product question:** the reviewed final harvest insert policy checks authentication and owner ID, not a `farmer` membership. The UI is branded for farmers, but a logged-in non-farmer can appear able to submit a harvest listing if the form is reachable. Confirm whether this is intentional self-service or whether the UI/API/RLS should require farmer membership. Do not change this before product/security approval.
- Farmer dashboard checks either legacy `profiles.role='farmer'` or farmer membership. This is a workspace visibility check, not proof of verified farmer identity.

### Marketplace seller

- Marketplace seller application flow creates/updates a pending business organization and a `module_access_applications` row; application status and supporting evidence are owner-scoped.
- Product submission page and `POST /api/seller/products` both call `findMarketplaceOrganizationWithAccess("create")`.
- That helper resolves the authenticated user's own verified organizations and active organization memberships, then checks the scoped `user_module_grants` permission through `has_module_access`.
- Product submissions are saved as drafts. Database seller submission trigger and RLS also constrain owner identity and seller/organization membership; publication/moderation is separate.
- Do not treat a self-selected `seller` role as permission to create products. The verified organization and scoped grant are the effective gate.

### Plant Market seller / gardener

- `POST /api/plant-seller/products` and the product form require a verified `gardener_profiles` identity **and** active global `plant_market.create` module grant.
- Plant Market identity is separate from Marketplace business seller identity. The Marketplace grant does not authorize Plant Market product submission.
- Products are submitted as drafts.

### Transport provider and customer

- Any authenticated user can create a transport booking for themselves. Booking visibility is limited to the customer, selected partner, or verified partners for open bookings.
- A user may submit a `transport_partners` row only in `pending` status. Verification status is not client-updatable; admin review is required.
- Only verified partners may read open bookings and create quotes. Quote insertion is owner-bound and quote status begins pending.
- Booking update grants are limited to booking status/selection fields; quote updates are limited to status. Contact details are restricted to the customer and selected partner.
- Admin transport verification function still checks legacy `profiles.role='admin'`; this is a compatibility dependency to reconcile with the newer delegated admin permission model.
- Transport UI uses direct browser Supabase operations, so database RLS and column grants are critical enforcement—not UI checks.

### Employer and job seeker

- `submitJobPost` authenticates the user, sets `employer_id` to that user, and inserts a pending job post. It does **not** call `checkModuleAccess("employer", ...)` or check an employer role membership.
- The reviewed jobs migration allows authenticated users to create their own draft/pending posts; public readers only see published, in-deadline jobs. The employer module identity was added separately later.
- **Open policy/product question:** is job posting intended to be open to any authenticated account with admin moderation, or restricted to an approved employer identity? Current action + RLS support the former. If the latter is required, the server action and RLS need coordinated change and regression tests.
- Job application action authenticates the candidate, fetches a published/non-expired job, and inserts the application with `candidate_id` set to the current user. RLS independently binds the applicant to `auth.uid()` and job state.

### Reseller

- `POST /api/reseller/links` checks the legacy `profiles.role === "reseller"` before calling `create_reseller_link`.
- This is inconsistent with the membership-based dashboard model. A reseller membership with a non-reseller legacy primary role may see a reseller card but fail link creation. Before changing this, inspect the RPC and payout/attribution invariants; do not replace this with a client-supplied role check.

### Admin seller controls

- Seller permission listing/revocation APIs use delegated `seller_access.read/revoke` capabilities with a legacy `catalog.moderate` fallback.
- Database functions also validate admin/delegated permission and record audit events.
- Keep these operations permission-specific; generic `admin` display membership alone must not expose payment, moderation, or seller-grant actions.

## Cross-cutting conclusions

1. Role memberships determine which workspaces can be shown; they are not sufficient authorization for protected business actions.
2. Module grants are scoped and expiring; preserve the scope and expiry checks.
3. Identity applications, verified profiles, organization ownership/membership, and resource ownership are separate authorization dimensions.
4. Dashboard role cards currently used the label “সক্রিয়” for every membership. The implementation branch now says “নির্বাচিত” and explains that selection does not imply verification or special permission.
5. Legacy primary-role checks remain in at least reseller link creation and transport partner admin verification; a migration to membership-based decisions needs separate server/RPC review.
6. The job posting and harvest posting rules are currently more permissive than the “role workspace” labels might imply. Confirm product intent before tightening them.

## Canonical role registry implementation in the Phase 1 branch

- `lib/auth/roles.ts` now contains the application-level canonical role catalogue, self-service allow-list, legacy alias normalization, Bengali labels, and workspace destinations.
- Known read aliases normalized: `transport_provider → transport`, `gardener → rooftop_gardener`.
- This is a presentation/type utility only. It does not create memberships, change database role values, or authorize an action.
- Dashboard role membership display now normalizes those aliases and labels the cards “নির্বাচিত”.
- Existing role-specific route destinations and server-side authorization gates remain unchanged.

## Remaining Phase 0 checks

- [ ] Review remaining role-sensitive API endpoints and all role-related SQL functions/triggers/RLS policies, including reseller payout and harvest update edge cases.
- [ ] Confirm the intended farmer-only vs authenticated-user harvest posting policy.
- [ ] Confirm open self-service job posting vs approved-employer-only policy.
- [ ] Trace transport admin verification through current admin permission model.
- [ ] Trace every remaining legacy `profiles.role` check, especially reseller, admin, OAuth/post-login, and older admin policies.
- [ ] Run existing role, API hardening, module access, seller submission, harvest publication, transport, and identity regression scripts in a local checkout/CI environment.
- [ ] Validate against staging fixtures and real policy behavior before considering any schema/RLS change.

## Safety

No schema, RLS, auth, role grant, production data, or deployment change was made. The canonical role registry and dashboard label change are application-only and remain in draft PR #496. No merge or deployment was performed.


## Expanded legacy-primary-role and reseller payout trace

### Confirmed legacy `profiles.role` authorization call sites

| Call site | Legacy condition | Protected operation / impact |
|---|---|---|
| `app/api/reseller/links/route.ts` | `profile.role === 'reseller'` | API referral-link creation |
| `supabase/migrations/004_referral_order_commission_rpc.sql` — `create_referral` | `profiles.role='reseller'` | Older referral creation RPC; later migrations add/replace other referral routines, so verify which function signature is still called in the deployed schema |
| `supabase/migrations/004_referral_order_commission_rpc.sql` — `set_order_status` | `profiles.role='admin'` | Legacy order status mutation function |
| `supabase/migrations/20261022130000_admin_transport_partner_verification.sql` | `profiles.role='admin'` | Transport partner list visibility and verification RPC |
| `supabase/migrations/20261026233434_harden_harvest_moderation.sql` | `profiles.role='admin'` | Harvest moderation trigger and moderation RPC |
| `supabase/migrations/20261026233500_harden_marketplace_order_transitions.sql` | `profiles.role='admin'` | Marketplace order transition branch |
| `lib/admin/authz.ts` | `profile.role === 'admin'` | Legacy admin console page/API capabilities |
| `supabase/migrations/20261105190000_enforce_financial_admin_capabilities.sql` | Replaces public payout/commission functions with private capability-checked implementations | Financial approval and completion; must preserve wrapper/function privilege boundaries |

This is the confirmed subset from inspected call sites and migrations, not a guarantee that every historical migration/function is still deployed or reachable. Older migration files are migration history; latest effective function definitions must be reconciled in order against the actual deployed migration ledger before changes.

### Reseller payout lifecycle

1. Reseller reads their own `reseller_commissions` and `commission_payouts` rows in the dashboard; products/referral links are separately loaded.
2. `request_commission_payout(amount, method)` is an authenticated-user RPC. It locks the user's profile row, calculates approved commission less already reserved requested/approved payouts, and creates a requested payout. It does not itself rely on `profiles.role='reseller'`; the balance is scoped to `auth.uid()`.
3. `approve_commission_payout` is moved to private `private.approve_commission_payout` and requires `has_admin_permission('payouts.approve')`.
4. `complete_commission_payout` is moved to private `private.complete_commission_payout` and requires `has_admin_permission('payouts.complete')`; it requires an already approved payout, locks the reseller profile and commission rows, allocates partial payments, and stores a payment reference.
5. `approve_reseller_commission` is moved to a private function requiring `has_admin_permission('commissions.approve')`.
6. The 2026-11-05 migration explicitly seeds `commissions.approve` and `payouts.complete` for `super_admin`; inspect the later role-permission seed history before assuming `payouts.approve` is also assigned to a given admin role.

**Payout safety invariant:** do not replace the private capability checks with `profiles.role='admin'`, do not permit client writes to financial ledger tables, and do not bypass the separate requested → approved → paid sequence. Verify the public wrapper functions call the private routines and are the only executable authenticated entry points after the latest migrations.

### Admin authorization has two parallel models

- `lib/admin/authz.ts` supports the legacy admin console only when `profiles.role='admin'`, and only for a fixed allow-list of lower-risk console capabilities. High-risk financial and recovery capabilities are intentionally excluded.
- `lib/admin/permission-service.ts` calls `has_admin_permission(capability)` for delegated admin permissions and fails closed if the RPC errors or does not return a boolean.
- Some SQL functions use `is_admin()`; some newer functions use `has_admin_permission()`; transport verification and older harvest/order workflows still have direct profile-role predicates.
- These models must not be merged by simply treating any admin role membership as global admin. Scope, capability, expiry/revocation and audit requirements must be retained.

### Transport verification and access matrix

| Operation | Current gate observed |
|---|---|
| Apply as transport partner | Authenticated owner submits own partner row, initially pending |
| Read own partner record | Owner |
| Read verified partners | Verified status |
| Read as admin | Legacy `profiles.role='admin'` in the inspected transport policy |
| Verify/reject/suspend partner | `admin_set_transport_partner_verification`; legacy admin profile check |
| Read open bookings | Verified partner |
| Create quote | Verified partner + quote owner set to authenticated user |
| Read booking contact details | Customer and selected partner, not all providers |

The transport admin RPC is security-definer and explicitly revokes public/anon execution, granting authenticated execution; its internal legacy admin predicate is therefore the decisive authorization check. The later delegated admin model does not automatically grant access to this RPC.

### Additional implementation risks found

- `components/dashboard/ResellerDashboard.tsx` calls `create_reseller_link` directly from the browser, whereas `app/api/reseller/links/route.ts` checks the legacy primary role. The database RPC remains the final enforcement boundary and must be inspected in its latest definition before treating either UI or API as authoritative.
- `components/dashboard/ResellerEarnings.tsx` contains hard-coded sample commission rows and sample performance figures. It is not a reliable production payout ledger and should not be used as a financial source of truth.
- The reseller dashboard's commission query is user-filtered by `reseller_id=auth.uid()`; the products list is public active/stock-positive inventory. This relies on RLS to prevent cross-reseller commission leakage.
- Legacy order status functions and marketplace order transition functions have multiple historical definitions. Do not edit the earliest migration in isolation; determine the final installed function body and grants first.

## Remaining call-site reconciliation before Phase 0 sign-off

- [ ] Enumerate every SQL function body and RLS policy in the complete migration chain that references `profiles.role`, `is_admin()`, or `has_admin_permission()`, including later replacement migrations.
- [ ] Inspect the latest definitions and execute grants for `create_reseller_link`, `request_commission_payout`, public payout wrappers, and `admin_set_transport_partner_verification`.
- [ ] Inspect reseller commission/payout table RLS policies and direct client write grants.
- [ ] Inspect all transport partner and quote table policies, including column-level UPDATE restrictions and later policy replacements.
- [ ] Trace every API and admin UI entry point for payout approval/completion and transport review; confirm the required capability strings and seed grants.
- [ ] Add focused tests for reseller membership vs legacy primary-role mismatch, duplicate payout reservation, partial settlement, payout state ordering, delegated transport reviewer denial/allow behavior, and audit event creation.
- [ ] Confirm staging deployed migration history matches the repository before any function or policy migration is authored.


## High-priority migration-chain concern: payout RPC wrappers

A sequential source review found a specific item that must be treated as a release blocker until reconciled against the target database:

- `016_payout_settlement.sql` defines public `approve_commission_payout(uuid)` and `complete_commission_payout(uuid,text)` as SECURITY DEFINER functions and grants execution to authenticated users. The original `complete` implementation accepts both `approved` and `requested`, and auto-approves a requested payout before marking it paid.
- `20261105190000_enforce_financial_admin_capabilities.sql` creates new private functions that require `payouts.approve` and `payouts.complete`, with a stricter approved-before-paid transition and partial commission allocation.
- However, the inspected migration text only creates/revokes/grants the **private** functions. It says existing public RPC signatures are wrappers, but the inspected migration does not itself replace the public functions with SQL wrappers that call those private functions.
- The earlier `20261021205215_secure_definer_rpc_permissions.sql` only adjusts EXECUTE grants on the public functions; it does not replace their bodies.
- The later `20261201180352_harden_security_definer_api_grants.sql` does not mention the payout functions in its explicit grant section.

**Interpretation:** the repository migration chain does not visibly prove that the public authenticated RPC entry points route through the newer private capability-checked implementations. The old public functions may therefore remain callable with their older `is_admin()` check and older state transition. This is a source-chain concern, not a claim about the live database: inspect `pg_proc` definitions, function owners, SECURITY DEFINER flags, ACLs, and migration history in staging before deciding actual exposure.

Also, `20261105190000` seeds `commissions.approve` and `payouts.complete` for `super_admin`, but does not seed `payouts.approve` in that INSERT. The later inspected admin hardening migration seeds seller-access capabilities only. Confirm whether `payouts.approve` is granted by another migration or whether the intended approval capability is unavailable to the default super-admin role.

**Required remediation plan (not applied):**
1. Inspect deployed function definitions and grants in a read-only staging session.
2. If confirmed, create explicit public SQL wrapper functions that delegate to the private capability-checked functions, revoke old direct paths, and preserve only intended authenticated/service-role execution.
3. Decide and seed `payouts.approve` only for the intended admin role(s), with audit coverage.
4. Add SQL regression tests: non-admin denied; delegated reviewer with approve capability can approve; completion-only capability cannot approve; approval-only capability cannot complete; requested payout cannot be marked paid directly; duplicate/partial payouts cannot over-allocate.
5. Test transaction rollback and concurrent requests before production approval.

No migration or payout function was changed in this branch.
