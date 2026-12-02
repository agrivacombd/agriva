# AGRIVA Phase 0 — Role, identity and authorization findings

**Status:** Static source review of `main` migrations and application files; not a live database audit.  
**Reviewed:** 2026-12-03  
**Scope:** Role membership, role selection, seller/transport/employer identity, jobs, and delegated admin permissions.

## Executive summary

AGRIVA already has the beginnings of a multi-role account model. A user account can hold multiple entries in `user_role_memberships`, while `profiles.selected_roles` stores the self-selected role set and `profiles.role` remains a legacy primary-role field. This is not yet a complete multi-profile/workspace model: the role picker, membership table, legacy role checks, module grants, and domain-specific identity records are separate concepts and are not consistently used by every feature.

**Recommendation:** Do not add a new generic `role_profiles` table or rewrite authorization yet. First standardize the role catalogue and document the mapping from each user-facing role to its identity/application records and module permissions. Then build role workspaces as a presentation layer over the existing verified authorization model.

## Evidence reviewed

- `20261025164429_secure_profile_role_updates.sql`: authenticated users may update only `profiles.full_name` and `profiles.phone` directly.
- `20261025180000_add_user_role_memberships.sql`: creates `user_role_memberships`, owner/admin read policy, admin management policy, and seeds legacy farmer/reseller/admin roles.
- `20261025230000_sync_signup_role_memberships.sql`: signup creates a safe legacy primary role; admin primary-role changes are restricted.
- `20261027212516_expand_public_user_roles.sql` and `20261027212523_secure_signup_role_assignment.sql`: expands legacy enum and allow-lists signup roles; admin excluded from public signup.
- `20261028193000_signup_multi_role_memberships.sql`: adds `profiles.selected_roles`, self-service allow-list, signup membership creation, and `update_my_role_memberships(text[])`.
- `20261028220000_preserve_non_self_service_role_memberships.sql`: narrows role-picker deletion to self-service roles, preserving separately managed memberships.
- `20261022100000_transport_booking_mvp.sql` and `20261022130000_admin_transport_partner_verification.sql`: transport partner identity and verification status are separate from role membership.
- `20261025110000_agriculture_jobs_marketplace.sql`: job posts and applications are tied to employer/candidate user IDs; table policies primarily check ownership/status rather than role membership.
- `20261029120000_separate_seller_marketplace_from_harvest.sql`: seller product creation checks seller/organization membership and creates draft listings; moderation is a separate capability.
- `20261030130000_employer_identity_module.sql`: employer module application identity is separate from general role membership.
- `20261128160000_admin_p0_permission_hardening.sql` and `20261130072030_admin_seller_lifecycle_controls.sql`: delegated admin permissions and module-scoped grants/suspensions are separate from public role membership.
- Application references reviewed: `app/profile/page.tsx`, `app/dashboard/page.tsx`, `lib/auth/roles.ts`, and `app/page.tsx`.

This is source inspection only. No production database was queried and no migration was executed.

## Current identity layers (keep these distinct)

| Layer | Existing representation | Meaning |
|---|---|---|
| Account/person | `profiles` | One account identity and basic personal fields |
| Legacy primary role | `profiles.role` | Compatibility field; still used by older code and some admin policies |
| Self-selected role set | `profiles.selected_roles` | User's chosen work intentions; allow-listed by database constraint/RPC |
| Role membership | `user_role_memberships` | Role membership records; some memberships are self-service, others separately managed |
| Verified identity/application | Domain records such as `transport_partners`, `module_access_applications`, `organizations` | Application and review state for a specific business identity |
| Module permission | `user_module_grants` and admin permission helpers | Scoped read/create/update capabilities; may expire or be revoked |
| Resource ownership | e.g. `job_posts.employer_id`, `transport_bookings.customer_id` | Ownership of an individual business record |

A selected role must never automatically mean verified identity, seller approval, employer publishing permission, transport-partner verification, moderation authority, payment reconciliation, or admin access.

## Role naming crosswalk

| User-facing role | Names present in code/schema | Current concern |
|---|---|---|
| Farmer | `farmer` | Also appears in seller-product moderation logic; harvest listing identity should remain distinct from marketplace seller approval |
| Buyer | `buyer` | Buyer actions should be capability-checked and tied to account ownership |
| Marketplace seller | `seller`, `organization`, legacy `reseller` | Organization membership and scoped marketplace grants are not interchangeable |
| Reseller | `reseller` | Legacy role and referral/payout domain; do not merge with seller |
| Transport provider | `transport`, `transport_provider` | Partner record + verification status are separate; migration policies still use legacy `profiles.role='admin'` for review |
| Job seeker / worker | `job_seeker`, `worker` | Candidate application ownership exists; role-specific profile fields not established by reviewed migration |
| Employer | `employer` | Employer application/module identity is distinct from role selection; job post ownership policies do not visibly require an employer membership in the reviewed migration |
| Student | `student` | Dashboard also maps educator to learning resources |
| Educator | `educator` | Not in self-service signup allow-list in reviewed RPC; preserve managed membership semantics |
| Expert / agriculturist | `expert`, `agriculturist`, legacy enum `agronomist` | Alias normalization is inconsistent |
| Rooftop gardener | `rooftop_gardener`, legacy enum `gardener` | Plant Market identity/application and grants must remain authoritative |
| Organization | `organization` | Can be a managed membership; business ownership and scoped grants still required |
| Administrator | `admin` plus delegated admin permissions | Never self-selectable; legacy global admin and delegated permission checks coexist |

The role list in `lib/auth/roles.ts` currently recognizes only `farmer`, `reseller`, and `admin`, while `app/dashboard/page.tsx` contains a much broader union and display map. This is a concrete source-level consistency gap.

## Preliminary capability and identity matrix

| Area | Role/identity signal found | Additional gate to preserve |
|---|---|---|
| Farmer workspace / farm management | Farmer membership and farm ownership patterns | Farm-scoped module grant/ownership; inspect all farm policies before changes |
| Harvest listing | Farmer identity / harvest routes | Listing ownership, moderation and any sell-harvest module grant |
| Marketplace product listing | Seller or organization membership in insert policy | Draft-only submission, organization scope, active module grant, moderation |
| Plant Market | Gard​​ener identity/application | Verified/approved Plant Market grant and suspension state |
| Transport partner | `transport_partners` row | `verification_status='verified'` for open-booking visibility; admin review |
| Transport customer | Booking `customer_id` | Booking ownership and contact-data party access |
| Employer / job publisher | `job_posts.employer_id`; employer module application type | Approved employer identity/module grant should be explicitly traced before role workspace exposes publishing |
| Job applicant | `job_applications.candidate_id` | Published job/deadline checks and candidate ownership |
| Reseller | Reseller membership and referral/payout domain | Payout and balance permissions must remain server-side |
| Admin operations | `is_admin()`, `has_admin_permission()`, legacy `profiles.role='admin'` | Permission-specific checks, scope, audit trail, and no client-side role grant |

## Risks / inconsistencies to resolve before schema changes

1. **Three role sources coexist.** The legacy enum/profile role, `selected_roles`, and `user_role_memberships` can diverge. Dashboard and authorization code must not assume they are interchangeable.
2. **Role vocabulary is fragmented.** Examples include `transport` vs `transport_provider`, `expert` vs `agriculturist` vs `agronomist`, and `rooftop_gardener` vs `gardener`.
3. **Role picker must preserve managed memberships.** The later RPC migration deliberately deletes only the self-service allow-list. Any rewrite must preserve admin, organization, educator, worker, and other separately granted memberships.
4. **Admin checks are mixed.** Some older policies/functions check `profiles.role='admin'`; newer controls use `is_admin()` or delegated `has_admin_permission()`. This needs an explicit compatibility and migration plan.
5. **Membership is not verification.** Transport partner approval and seller/employer/Plant Market module applications/grants must remain separate.
6. **Job publishing authorization needs a focused follow-up.** The reviewed jobs migration uses employer ownership and allowed post states for insert/update; it does not itself show an employer-membership or employer-module-grant predicate. Trace later migrations, API routes, and server actions before deciding whether this is a gap or intentionally public self-service.
7. **Seller logic is domain-specific.** Marketplace product insert requires seller/organization membership, while a moderation trigger also recognizes farmer. Do not unify harvest and marketplace seller journeys without reviewing all policies and trigger branches.
8. **No dedicated role-profile record is proven yet.** Existing reviewed structures do not establish separate editable profile data for every selected role. Inventory role-specific tables before proposing new typed tables.

## Phase 0 remaining verification checklist

- [ ] Enumerate every read/write of `profiles.role`, `profiles.selected_roles`, and `user_role_memberships` across app, API, server actions, SQL functions, triggers, and RLS.
- [ ] Inventory `module_access_applications`, `user_module_grants`, `admin_user_roles`, organization ownership, and all related RLS policies.
- [ ] Trace all farm, harvest, marketplace, Plant Market, transport, jobs, reseller, learning/expert, and admin write paths.
- [ ] Confirm employer publishing gate and transport partner write/update restrictions.
- [ ] Test role-picker RPC with duplicate, empty, null, invalid, and mixed managed/self-service roles; verify managed roles survive.
- [ ] Build a role × action × resource-scope authorization matrix from the final policies.
- [ ] Inspect existing data counts and orphan/mismatched role records in a safe staging/read-only environment.
- [ ] Add regression tests for privilege escalation, cross-user access, grant expiry/revocation, and account multi-role switching.
- [ ] Only then design a backwards-compatible migration for any missing typed role profile fields.

## Recommended next implementation sequence

1. Finish Phase 0 code/RLS/API usage inventory and authorization matrix.
2. Add a canonical typed role registry and alias-normalization tests in application code, without changing database values or authorization decisions.
3. Refactor dashboard presentation to show one clear workspace per selected/available role while deriving privileged actions from verified grants.
4. Add role-specific profile forms only where existing domain tables do not already hold that data.
5. Add integration tests and staging migration rehearsal before any schema migration.

## Safety boundaries

- No production database access or migration execution in this review.
- No privilege changes, grants, RLS changes, or role renames proposed by this document.
- Do not merge or deploy this work until tests, preview QA, and owner approval are complete.
