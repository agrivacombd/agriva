# AGRIVA role and permission inventory — Phase 0 working notes

**Status:** Initial static-code inventory; not a completed authorization audit.
**Baseline:** `main` at 2026-12-03.
**Purpose:** Map current role naming and authorization boundaries before changing the role-profile schema.

## 1. Confirmed existing structures

| Structure | Observed use | Design consequence |
|---|---|---|
| `profiles` | Account/person record; legacy `role`; `selected_roles` added later | Keep as account-level identity and compatibility surface |
| `user_role_memberships` | User-to-role membership; unique per user/role; RLS owner/admin read and admin management policy | Reuse; do not create a second membership table |
| `update_my_role_memberships(text[])` | Self-service role selection with an allow-list; later migration preserves non-self-service memberships | Audit every caller and writer before changing behavior |
| `handle_new_user()` | Signup trigger creates profile and selected memberships from allow-listed metadata | Signup selection is not approval and must not become a permission grant |
| Seller application/grant/moderation systems | Separate seller lifecycle and product moderation policies are present in migrations | Keep approval and module permissions independent of selected roles |

Relevant migrations currently visible in the repository:
- `20261025180000_add_user_role_memberships.sql`
- `20261025230000_sync_signup_role_memberships.sql`
- `20261027212516_expand_public_user_roles.sql`
- `20261027212523_secure_signup_role_assignment.sql`
- `20261028193000_signup_multi_role_memberships.sql`
- `20261028220000_preserve_non_self_service_role_memberships.sql`
- `20261029120000_separate_seller_marketplace_from_harvest.sql`
- `20261029130000_compat_seller_submission_with_current_schema.sql`

## 2. Role naming currently differs by layer

| Concept | Signup/profile allow-list | Membership values | Dashboard type/map | Minimal auth helper |
|---|---|---|---|---|
| Farmer | `farmer` | `farmer` | `farmer` | `farmer` |
| Buyer | `buyer` | `buyer` | `buyer` | Missing |
| Seller | `seller` | `seller`, `reseller` | `seller`, `reseller` | Missing |
| Transport | `transport` | `transport`, `transport_provider` | Both | Missing |
| Job seeker | `job_seeker` | `job_seeker`, `worker` | Both | Missing |
| Employer | `employer` | `employer` | `employer` | Missing |
| Student | `student` | `student` | `student`, plus educator alias in UI | Missing |
| Expert | `agriculturist` | `expert`, `agriculturist` | Both | Missing |
| Educator | Not in signup list | `educator` | `educator` | Missing |
| Organization | Not in signup list | `organization` | `organization` | Missing |
| Rooftop gardener | `rooftop_gardener` | `rooftop_gardener` | `rooftop_gardener` | Missing |
| Admin | Not self-selectable | `admin` | `admin` | `admin` |

This is a naming inventory, not a recommendation to merge these concepts. In particular, harvest seller, marketplace seller, plant seller and reseller may have different commercial and approval lifecycles.

## 3. Confirmed code-level inconsistencies

- `lib/auth/roles.ts` currently recognizes only `farmer`, `reseller`, and `admin`.
- `app/dashboard/page.tsx` contains a broader role map, including legacy aliases.
- `app/profile/page.tsx` reads membership roles and normalizes some legacy aliases locally.
- `components/auth/SignupExperience.tsx` offers eight self-selected roles.
- Database membership constraints include additional values not exposed by signup/profile.
- The role picker is not yet a full independent role-profile manager.
- Seller product creation policy uses explicit membership checks for seller/organization, while product moderation and verification are separate mechanisms.

## 4. Security invariants to preserve

1. Self-selected roles personalize the UI; they do not approve the user.
2. Seller, plant seller, transport provider, employer, expert, organization and admin privileges must be granted only through their reviewed workflows.
3. A client-supplied role, status, user ID, approval flag or grant must never be trusted for authorization.
4. Server checks and Postgres RLS must both enforce ownership and permissions.
5. Admin/staff-assigned memberships must not be deleted by self-service role updates.
6. Removing a role must not delete listings, orders, payments, applications, verification evidence or audit history.
7. Any privileged approval, suspension, payout or moderation change must be attributed and audited.

## 5. Phase 0 investigation still required

- [ ] Enumerate every read/write of `profiles.role`, `profiles.selected_roles`, and `user_role_memberships` across app, API, SQL functions and scheduled jobs.
- [ ] Enumerate every role/application/verification/grant table and map its owner, lifecycle, RLS, Storage bucket and reviewer permissions.
- [ ] Trace role-specific dashboard links to their actual route guards and API checks.
- [ ] Trace all product/harvest/plant listing create, update, publish and moderation paths.
- [ ] Test self-service RPC with allowed, disallowed, duplicate, empty, null and staff-managed memberships.
- [ ] Build an authorization matrix with allow and deny tests for each role and action.
- [ ] Map legacy data counts before proposing any canonical key or alias migration.
- [ ] Document rollback and reconciliation queries for each additive migration.

## 6. Do not implement yet

Do not add `role_profiles`, rename role keys, or rewrite RLS until the investigation checklist above is complete. The existing role system has production history and protected workflows; the correct first move is inventory and tests, not a speculative schema migration.

## 7. Sources inspected

- `lib/auth/roles.ts`
- `app/profile/page.tsx`
- `app/dashboard/page.tsx`
- `components/auth/SignupExperience.tsx`
- The migration files listed in section 1
- Seller product insert and moderation policies in `20261029120000_separate_seller_marketplace_from_harvest.sql`

Authenticated end-to-end behavior, all SQL functions/policies, and production data were not exhaustively tested as part of this initial note.
