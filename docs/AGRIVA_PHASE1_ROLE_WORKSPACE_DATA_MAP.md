# AGRIVA Phase 1 — Role workspace data-source map

**Status:** Design inventory only; no new profile schema or data writes.  
**Branch:** `implementation/rural-first-phase-0-1`

## Workspace design rule

A role card is a shortcut to a task workspace, not an approval badge. Each workspace should show four separate things:

1. **Profile information** — fields the user owns and can edit.
2. **Verification / application state** — pending, approved, rejected, suspended, or not required.
3. **Available actions** — derived from server-confirmed membership, ownership, module grants, and resource state.
4. **Activity / records** — orders, listings, bookings, applications, commissions, or other user-owned records.

Never infer verification from `user_role_memberships` or `profiles.selected_roles`. Never expose payout, moderation, admin, or another user's data because a workspace is visible.

## Existing data sources and proposed workspace treatment

| Workspace | Existing source tables / records found | Verification / authorization source | Phase 1 workspace contents |
|---|---|---|---|
| Farmer | `profiles`, `farms`, `farm_diary`, `products`, `harvest_listings`, `marketplace_orders`; `farmer_profiles` exists in module-access foundation | Farm/resource ownership; farmer profile review state where used; harvest listing owner/status | Farm summary, harvest posts, products, orders, diary, buyer demand and weather shortcuts |
| Buyer | `profiles`, marketplace orders/cart, buyer demands/RFQ | Authenticated identity, order/customer ownership, demand ownership and state | Search, cart, orders, demand/RFQ status |
| Marketplace seller / organization | `organizations`, `organization_members`, `module_access_applications`, `user_module_grants`, marketplace products/orders | Verified organization + active scoped Marketplace grant; org owner/member and order ownership | Business profile, application status, grant status, products, stock and seller orders |
| Reseller | `reseller_links`, `reseller_commissions`, `commission_payouts`, products | Current link creation has legacy primary-role check; payout ledger and approval RPCs are server controlled | Referral links, commission ledger, payout requests/status; never sample financial values |
| Transport customer | `transport_bookings`, `transport_booking_contacts`, quotes | Booking customer ownership; contact data restricted to customer/selected partner | Create booking, booking status, received quotes |
| Transport provider | `transport_partners`, `transport_quotes`, bookings | Partner verification status must be verified for open booking/quote actions; review still legacy admin gated | Partner vehicle/profile details, verification state, available jobs, submitted quotes |
| Job seeker / worker | `job_applications`, CV records/storage, profiles | Candidate ownership, published job and deadline | CV status, applications, saved/relevant jobs |
| Employer | `module_access_applications` with module `employer`, `user_module_grants`, `job_posts` | Employer identity application/grant exists, but current job post action/RLS permits authenticated pending posts; product decision unresolved | Employer application state, company info, job posts and applicants; publish actions only after intended policy is confirmed |
| Student / educator / expert | Learning content, correction reports and contributor workflows | Public learning access vs separately reviewed correction/contributor permissions | Learning progress/bookmarks if source exists; correction/contribution status; do not imply all have contributor permission |
| Rooftop gardener | `gardener_profiles`, Plant Market applications/grants, Plant Market products/orders | Verified gardener identity + active Plant Market module grant | Garden profile, verification, plant listings and orders |
| Organization | `organizations`, `organization_members` | Organization ownership/active membership and scoped module grant | Organization switcher, team role, business modules the member can access |
| Admin | `admin_user_roles`, `admin_roles`, `admin_role_permissions`, audit log | `has_admin_permission(capability)` or specific legacy admin allow-list; scoped/expiring grants | Only the modules/capabilities actually authorized; never generic admin role as blanket access |

## Profile field strategy

- Keep the account/person identity in `profiles` (name, phone, account-level settings).
- Reuse existing domain tables before adding any role-specific table.
- Use `organizations` for business identity and `organization_members` for team access; do not duplicate this in a generic role JSON blob.
- Use `transport_partners` for vehicle/operator details and verification.
- Use `gardener_profiles` for Plant Market gardener identity.
- Use `farmer_profiles` only where its review lifecycle is genuinely used; do not assume every harvest seller needs a separate verification record.
- Employer application exists, but the inspected migration only extends the module application/grant catalogue. No dedicated employer profile table was established in this review.
- For student, educator, expert, worker, and job seeker, inspect CV/profile/contributor records before deciding whether missing editable profile fields require a typed table.
- A single account can belong to multiple organizations. Workspace navigation should let the user switch organization context without changing account identity.

## Dashboard implementation gaps to address in small steps

1. The main dashboard still has its own role union and role metadata map; use `AgrivaRole` and the canonical registry instead of maintaining a second catalogue.
2. The profile role picker still has a local role array and a duplicate alias map. It should consume `SELF_SERVICE_ROLES` and `normalizeAgrivaRole` while preserving the database RPC allow-list exactly.
3. The current `ROLE_HOME` values are navigation hints, not guaranteed accessible routes or permissions. Before using them as workspace cards, verify every destination and provide a clear empty/pending state.
4. Some workspaces are only task landing pages, not separate editable profile screens yet. Add profile forms only after confirming the underlying fields and RLS.
5. Replace placeholder or sample financial values (notably `components/dashboard/ResellerEarnings.tsx`) with server/RLS-backed ledger data before exposing it as a financial workspace.
6. Add loading, empty, error, retry, and pending-verification states to each workspace; do not leave indefinite spinners or blank cards.

## Next safe implementation sequence

- Consolidate the dashboard and role picker onto the canonical registry with compile-time types and static tests.
- Build a workspace summary loader per domain that reads only the current user's rows and never treats client role state as authorization.
- Add separate profile sections using existing tables: Farmer/farm, Seller organization, Transport partner, Employer application, Gardener identity, Reseller preferences.
- Add integration tests for cross-account data isolation and permission/verification state changes.
- Only add typed profile tables after proving the existing source is insufficient and reviewing RLS/rollback.

## Open policy questions

- Should harvest listing creation require Farmer membership or remain open to any authenticated user?
- Should employer job posting require an approved employer grant or remain open for moderated pending submissions?
- Which exact admin capability should authorize transport partner verification, and should it be scope-aware?
- Which admin role(s) should receive `payouts.approve` separately from `payouts.complete`?

No database schema, RLS, role grant, production data, or deployment change is made by this document.


## Existing workspace implementation observations (source inspection)

| Workspace | What the current page already reads/shows | Gaps before a trustworthy workspace summary |
|---|---|---|
| Farmer | `FarmerDashboard` reads the signed-in user's farm, products, diary and marketplace orders; it has retry/error handling and explains order value is not payout | Does not yet show a dedicated farmer identity verification state; farm data is not a substitute for verified farmer identity. Confirm whether that state is required for each farmer action |
| Marketplace seller | `/seller/products` calls `findMarketplaceOrganizationWithAccess("read")`; this checks verified organization and scoped module grant before reading the user's products | Page currently redirects to generic verification page when access is absent; surface application state, organization name and exact read/create grant status without weakening the server gate |
| Plant Market seller | Product/order pages require `gardener_profiles.verification_status="verified"` and `plant_market.read`; list own products/orders and show product/order states | Need a common workspace summary for profile fields, application review note and grant state; never conflate gardener verification with Marketplace seller verification |
| Reseller | Main reseller component reads active products, own commissions and own referral links; it calls `create_reseller_link` directly | Workspace route guard checks only legacy `profiles.role='reseller'`; referral RPC/API still need migration-chain reconciliation. A separate Earnings page currently renders hard-coded sample commissions and click/order counters; this is not a real ledger and must be replaced or retired before users rely on it |
| Transport | `TransportBooking` reads own partner profile, bookings, quotes and booking contacts subject to RLS; partner object contains `verification_status` | Make customer and provider modes explicit; show partner verification state and distinguish allowed actions (apply while pending vs quote only when verified). Do not infer admin review permission from a role card |
| Rooftop gardener | `/garden` currently allows any authenticated user and the GardenClient stores personal garden records | This personal garden feature is not the same as verified Plant Market seller access. Show those as separate profile/service states |
| Employer / job seeker | Public Jobs page reads published posts; job-post action creates a pending post owned by the authenticated user. Job application action binds candidate to current user | Employer identity/grant state is not currently required to submit a pending job post; do not show “verified employer” unless a separate application/grant says so |
| Buyer | Marketplace, cart, order and demand pages are linked from dashboard | Need current-user order/demand counts and explicit loading/empty/error states; do not display counts until the relevant owner-filtered queries succeed |
| Admin | Admin routes have both legacy profile-role checks and delegated capability checks | Only show individual admin workspaces after server-side capability checks; no blanket Admin dashboard access based solely on selected role |

### Implementation decisions for this phase

- Dashboard and Profile role *catalogues* now derive from `lib/auth/roles.ts`; the registry is still presentation and selection metadata, not authorization.
- Profile role editing is derived from `SELF_SERVICE_ROLES`. Managed roles (reseller, worker, expert, educator, organization, admin) remain outside that picker and are not removed by the role-update RPC.
- The legacy profile primary role `reseller` is mapped to the `seller` self-service picker option only through a named compatibility helper, preserving the existing UI behavior. Reseller membership remains a separate canonical role.
- Workspace identity/verification panels should be added domain-by-domain, reusing the existing server-side checks and current-user-owned records. Do not create a generic “verified” field or generic role-profile JSON.
- The first workspace to upgrade should be Marketplace Seller, because the server helper already returns a verified organization with scoped module access; next Plant Market, Transport, Farmer, Reseller, Employer, Buyer and learning workspaces.
