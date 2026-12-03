# AGRIVA — Rural-first implementation roadmap and target architecture

**Status:** Proposed architecture and delivery plan. Not an implementation approval.
**Baseline:** `main` route inventory and current multi-role implementation reviewed 2026-12-03.
**Audience:** Product, design, frontend, backend, database, QA, operations.
**Primary context:** Bangladesh rural users; Bengali-first; low-cost Android; low bandwidth; low literacy.

---

## 0. Executive decisions

1. One authenticated account per person; multiple independent role profiles underneath it.
2. Preserve the existing `user_role_memberships` foundation. Do not introduce a parallel role system.
3. Separate four concepts in code and database:
   - **Role identity:** what kind of work/persona the user maintains.
   - **Role profile:** details and preferences for that persona.
   - **Application/verification:** review process for roles that require approval.
   - **Permission/grant:** actual ability to perform protected actions.
4. Organize the site by user tasks, not by internal departments or every available feature.
5. Keep legacy routes and data during migration; use redirects/adapters before removing anything.
6. Build incrementally behind feature flags. No production migration or release without explicit approval.
7. No release based only on developer review; include rural-user task testing.

## 1. Current-state baseline and risks

### Inventory
- 211 App Router page/API route files identified from the current `main` tree.
- 162 Supabase migration files identified.
- Route inventory is in `docs/AGRIVA_ROUTE_INVENTORY.md`.
- UX findings and audit limitations are in `docs/AGRIVA_RURAL_FIRST_FULL_SITE_AUDIT.md`.

### Existing multi-role foundation
- `public.user_role_memberships` stores role memberships.
- `profiles.selected_roles` stores self-selected role values.
- `update_my_role_memberships(text[])` updates the self-service role list.
- `profiles.role` remains a legacy compatibility field.
- Dashboard role map contains legacy aliases and different role names (e.g. seller/reseller, transport/transport_provider, student/educator, expert/agriculturist).
- `/profile` currently behaves mainly as a multi-role selector, not a set of independent role-profile workspaces.
- Signup currently asks for role choices at account creation.
- Existing seller verification, seller grants, and moderation rules are separate from the role picker and must remain separate.

### Risks to resolve before schema changes
- Role aliases and role taxonomy are inconsistent between signup, profile, dashboard, database constraints, and legacy consumers.
- The membership table currently mixes user-selected roles and roles that may be assigned by trusted staff. The self-service RPC has special preservation behavior; all writers and consumers need mapping.
- A generic role-profile JSON document would be tempting but would make validation, RLS, reporting, and data ownership harder. Do not use it for transactional or sensitive data.
- Existing seller/farmer/plant-seller flows have different tables, grants, APIs, and review requirements. Do not merge them until each lifecycle is mapped.
- Some public pages and data-backed screens need explicit loading, empty, error, offline, and success states.
- The full authenticated browser audit remains incomplete.

## 2. Product and navigation architecture

### Main navigation
Use the same five destinations on desktop and mobile:
1. **হোম**
2. **কেনাকাটা**
3. **বিক্রি**
4. **কৃষি সহায়তা**
5. **আমার অ্যাকাউন্ট**

Rare services, policies, company information, and specialist tools live under **আরও** or footer. Admin routes never appear in public navigation.

### Service taxonomy

| Main group | Services |
|---|---|
| কেনাকাটা | কৃষি উপকরণ, বীজ, গাছ/চারা, ফসল, পাইকারি অর্ডার |
| বিক্রি | ফসল বিক্রি, কৃষিপণ্য বিক্রি, বীজ/চারা বিক্রি, ক্রেতার চাহিদায় দর দেওয়া |
| খামার ও ফসল | খামার, ফসলের রোগ, আবহাওয়া, ক্যালেন্ডার, মাটি/সার, সেচ, বীজের পরিমাণ |
| বাজার ও হিসাব | বাজারদর, জমির মাপ, চাষের খরচ, লাভের হিসাব, ফসল তুলনা |
| কাজ ও শেখা | চাকরি, দৈনিক কাজ, CV/জীবনবৃত্তান্ত, নিয়োগ, শেখার কেন্দ্র, নিবন্ধ |
| পরিবহন ও সহায়তা | পরিবহন খোঁজা/দেওয়া, যোগাযোগ, অভিযোগ/সহায়তা |
| বাগান ও কমিউনিটি | ছাদবাগান, Green Exchange, সবুজ জীবন, প্রভাব/কমিউনিটি |

Keep every existing useful service reachable. Consolidate duplicate entry points, not underlying capabilities.

### Homepage hierarchy
1. One plain question: **আজ আপনি কী করতে চান?**
2. Six large task cards: কৃষিকাজ, পণ্য কেনা, ফসল বিক্রি, কাজ খোঁজা, পরিবহন, কৃষি শেখা.
3. A search field with example queries.
4. Seasonal/relevant services.
5. Popular marketplace items and current helpful content.
6. Trust/help block with phone/WhatsApp and privacy warning.
7. Footer links.

Do not put 15–30 equally weighted cards above the fold.

## 3. Role identity and profile architecture

### Canonical role registry

Create one shared registry used by signup, account, dashboard, navigation, APIs, and authorization helpers. Initial proposed identities (final taxonomy requires product approval):

| Canonical key | Bengali display | Self-service? | Additional review/grant |
|---|---|---:|---|
| farmer | কৃষক | Yes | Farm/feature access may have separate rules |
| buyer | ক্রেতা | Yes | No privileged grant |
| harvest_seller | ফসল বিক্রেতা | Yes/apply | Listing policy and ownership checks |
| marketplace_seller | কৃষি পণ্য বিক্রেতা | Apply | Seller approval/grant |
| plant_seller | গাছ ও চারা বিক্রেতা | Apply | Plant Market approval/grant |
| reseller | রিসেলার | Apply/eligibility | Reseller approval and payout controls |
| transport_provider | পরিবহন সেবাদাতা | Apply | Provider verification |
| job_seeker | চাকরিপ্রার্থী | Yes | No privileged grant |
| agricultural_worker | কৃষিশ্রমিক | Yes | Employer/job workflow checks |
| employer | নিয়োগদাতা | Apply | Employer verification before publishing if required |
| student | কৃষি শিক্ষার্থী | Yes | No privileged grant |
| educator | প্রশিক্ষক | Apply | Content/teaching permissions |
| expert | কৃষি বিশেষজ্ঞ | Apply | Credential review and expert grants |
| rooftop_gardener | ছাদবাগানকারী | Yes | Garden-specific access |
| organization | প্রতিষ্ঠান | Apply | Admin-reviewed membership |
| admin | প্রশাসক | No | Trusted admin provisioning only |

**Important:** Current database uses values such as `seller`, `transport`, `worker`, `agriculturist`, and `transport_provider`. Do not rename values in-place until a consumer/constraint/API inventory is complete. Introduce a canonical key-to-legacy alias map first, then migrate safely.

### User journey
- One signup/login and one account identity.
- Signup asks only for minimum account information; optional role choice can be skipped or deferred.
- After login, account page shows “আপনার পরিচয় ও কাজ”.
- Each role is an individual card with its own profile, status, edit action, and workspace action.
- Add a role through a short guided application; explain any approval requirement.
- Switch active workspace without signing out.
- Editing one role must not change another role's profile.
- A role can be paused/hidden without deleting business history.

### Role profile data model (target; additive migration only)

Keep existing `profiles` as canonical account/person data. Keep `user_role_memberships` as identity membership but clarify lifecycle and source.

Proposed additive tables:

```sql
-- Illustrative target schema, NOT a migration to run as-is.
create table public.role_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  role_key text not null,
  status text not null default 'incomplete'
    check (status in ('incomplete','active','paused','pending_review','changes_requested','rejected','suspended')),
  display_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, role_key)
);

create table public.role_profile_events (
  id uuid primary key default gen_random_uuid(),
  role_profile_id uuid not null references public.role_profiles(id) on delete restrict,
  actor_user_id uuid references public.profiles(id) on delete set null,
  event_type text not null,
  old_status text,
  new_status text,
  note text,
  created_at timestamptz not null default now()
);
```

Additional role-specific details stay in typed domain tables:
- farmer details: farm records, crop cycles, land/plot information.
- seller details: existing seller applications, seller business/profile records, marketplace grants.
- plant seller details: existing Plant Market application/profile records.
- transport details: existing provider and vehicle records.
- job seeker details: CV/profile and application records.
- employer details: organization and job-posting records.
- expert/educator details: credentials and review records.

Before creating any role-specific table, map and reuse an existing table if it already owns the same concept. Do not copy personal/transactional data into `role_profiles` JSON. Avoid duplicating phone/address/identity documents across roles unless there is a justified legal/operational reason.

### Membership lifecycle
- `selected_roles` is a preference/personalization field only; it is not authorization.
- `user_role_memberships` says the user has that identity; it does not imply approval for protected operations.
- Record membership source/actor and status explicitly in a future migration after all current writers are mapped (e.g. self_selected, application_approved, staff_assigned, system_migrated).
- Do not allow a self-service RPC to insert privileged roles or modify staff-assigned/admin roles.
- Remove/retire a role without deleting order, payment, listing, application, audit, or verification history.
- Keep `profiles.role` as compatibility-only until all reads/writes are migrated and monitored.

## 4. Authorization architecture

Use a single server-side authorization service and shared role registry. Avoid ad hoc role checks in each page.

### Authorization layers
1. Authentication: is there a valid signed-in user?
2. Identity: does this account have the relevant role membership?
3. Verification: has any required application been approved?
4. Grant: does the account have the specific module/action grant?
5. Ownership: is this record owned by the current user or explicitly shared?
6. Policy: does the requested state transition comply with business rules?

A protected seller listing action, for example, requires seller membership + approved seller status/grant + own seller record + draft moderation policy. Merely selecting seller in signup must never be enough.

### Target service API (conceptual)
```ts
getCurrentAccount()
listMyRoleProfiles()
getMyRoleProfile(roleKey)
updateMyRoleProfile(roleKey, validatedInput)
requestRoleActivation(roleKey, applicationInput)
getRoleWorkspace(roleKey)
requirePermission("plant_market.product.create")
requireOwnership(resourceOwnerId)
```

- Server components, server actions, route handlers, and database RLS must agree.
- Never trust client-provided role, user_id, approval status, or grant values.
- Service-role keys stay server-side.
- All privileged changes produce an audit event.
- Use deny-by-default policies; test negative access as carefully as successful access.

### RLS policy matrix

| Data | Owner | Other signed-in users | Staff |
|---|---|---|---|
| Account profile | Read/update permitted safe fields | Public-safe subset only | Audited support/admin access |
| Role profile | Own read/update allowed fields | No access unless explicitly public | Audited role-specific access |
| Role application | Own read/create; limited edits | No access | Assigned reviewer/admin |
| Verification documents | Own upload/read under strict private storage rules | No access | Authorized reviewer only |
| Membership | Own read; controlled self-service identity changes | No access | Trusted staff/system only for protected roles |
| Grants/permissions | Read minimal effective access if needed | No access | Trusted admin/service only |
| Orders/payments | Buyer/seller access according to transaction | No access | Restricted finance/support access |
| Audit events | Usually no direct access | No access | Authorized audit staff |

This table is a design target; exact policies must be derived from existing schema and data flows before migration.

## 5. Application architecture

### Target layers
- **Experience layer:** page layouts, Bengali copy, accessible controls, responsive navigation.
- **Journey layer:** task flows for buy, sell, farm, job, transport, learn, and role setup.
- **Domain layer:** account, role profile, marketplace, harvest, plant market, orders, jobs, transport, farm tools.
- **Application/service layer:** validated commands/queries, authorization, transaction orchestration.
- **Data layer:** Supabase Postgres, RLS, Storage, Auth, existing APIs.
- **Observability layer:** privacy-safe product events, audit events, errors, performance, and support feedback.

### Next.js structure (target direction, not an instruction to mass-move files)
```text
app/
  (public)/                 public pages and service directory
  (auth)/                   login, signup, recovery
  account/                  account overview and role profile management
    roles/[roleKey]/        one role profile and its workspace
  buy/                      buyer journeys (legacy routes redirect initially)
  sell/                     seller entry and guided listing journeys
  help/                     contact and contextual support
  admin/                    staff-only routes
components/
  navigation/               shared desktop/mobile navigation
  tasks/                    task cards and service groups
  forms/                    shared field, validation, upload, stepper
  feedback/                 loading, empty, error, offline, success
features/
  account/
  role-profiles/
  marketplace/
  harvest/
  plant-market/
  jobs/
  transport/
  farms/
  learning/
lib/
  auth/                      canonical roles and permission helpers
  validation/                shared schemas
  supabase/                  server/browser clients
  analytics/                 privacy-safe events
```

Keep current routes stable while extracting reusable features. Avoid a large risky folder reorganization as the first implementation step.

### Request/data flow
```mermaid
flowchart TD
  U[User on mobile or desktop] --> UI[Bangla-first page and task flow]
  UI --> APP[Server action or route handler]
  APP --> AUTH[Authentication and account identity]
  AUTH --> ROLE[Role membership and profile lookup]
  ROLE --> VERIFY[Verification and module grant check]
  VERIFY --> OWN[Ownership and business-rule validation]
  OWN --> DB[(Supabase Postgres with RLS)]
  DB --> APP
  APP --> STATE[Success, empty, error or retry state]
  STATE --> U
  APP --> AUDIT[Audit event and privacy-safe telemetry]
```

## 6. Shared UX system

### Bengali language rules
- Prefer everyday Bangla. Avoid untranslated “Dashboard”, “Cart”, “RFQ”, “CV”, “Custom”, “Latitude/Longitude”.
- Use short verb-first actions: “দাম দেখুন”, “পণ্য যোগ করুন”, “তথ্য ঠিক করুন”, “আবেদন পাঠান”.
- Explain unfamiliar concepts in one sentence next to the control.
- Keep one consistent translation for each concept across the site.
- English may be available as an optional language, but Bengali is the default for Bangladeshi rural audiences.

### Components to standardize
- Header, mobile navigation, breadcrumbs/back action.
- Task card and service-group card.
- Role profile card with state and next action.
- Step form, field, helper text, validation, upload progress.
- Loading, empty, error/offline, success and confirmation.
- Product/harvest card, price/quantity/unit display.
- Phone/WhatsApp support block and privacy warning.

### Visual/accessibility defaults
- Body and form copy 16px where practical; helper copy 14px minimum.
- Touch target minimum 44×44px.
- Strong contrast and visible focus; text/icon labels, never icon-only for primary actions.
- Avoid dense grids and tiny eyebrow labels.
- Keep sticky header, cookie banner, bottom navigation, and floating support from covering actions.
- Keyboard and screen-reader names for every control.
- Do not require GPS; offer district/upazila selection.
- No autoplay; responsive compressed images; lazy-load noncritical media.

## 7. Standard task-flow patterns

### Buy a product
Find product → understand unit/price/stock/delivery → choose quantity → review cart → confirm address/contact → payment or cash-on-delivery path if available → clear order confirmation → track order.

### Sell harvest
Choose crop → enter amount/unit → location (district/upazila first; GPS optional) → expected date → price/negotiable → contact visibility choice → review → publish/request review → status and buyer response.

### Sell a marketplace/plant product
Choose correct seller type → explain approval requirement → complete seller profile/application → review status → add product with example/photo guidance → preview → submit for moderation → show changes requested/approved state.

### Add a role
Choose “এই কাজের পরিচয় যোগ করুন” → explain what it enables → collect minimum role-specific information → upload only necessary evidence → show review status → activate permitted workspace when approved.

### Job seeker
Search by district/category → readable job card → requirements and pay shown clearly → apply with short form/CV optional if allowed → confirmation and application status.

### Transport
Choose pickup/delivery district/upazila → goods and quantity → date/time → vehicle type if known → contact method → request → compare/receive offers → confirm booking.

Every flow needs loading, empty, error, offline, success, cancellation, and retry states. Preserve user-entered values after errors.

## 8. Data and API design standards

- Validate every mutation on the server with shared schemas.
- Use stable IDs; do not use display labels as database role keys.
- Paginate long lists; filter on the server.
- Use idempotency keys or safe duplicate prevention for orders, payments, and submissions.
- Keep financial and order transitions server-controlled.
- Use explicit status enums and documented state transitions.
- Never leak raw SQL, stack traces, internal error codes, or private storage URLs in user-facing errors.
- Keep personal data minimal and avoid collecting NID/location unless essential.
- Make uploads private by default when they contain identity or verification material; enforce ownership and MIME/size limits.
- Preserve audit trail for approvals, rejections, role suspension, payouts, moderation, and sensitive changes.

## 9. Delivery roadmap

### Phase 0 — discovery and safety baseline (1–2 engineering weeks)
Deliverables:
- Full route owner matrix for all 211 route files.
- Map all role values, aliases, membership writers/readers, grants, application tables, RLS policies, and role dashboards.
- Identify duplicate routes, dead ends, forms, and API contracts.
- Capture baseline build, lint, typecheck, tests, route smoke tests, and performance.
- Write threat model and data migration/rollback plan.

Exit criteria:
- Every critical route has an owner and expected user/role.
- No unknown writer can grant protected membership or permissions.
- Data migration proposal has reviewed source-to-target mapping.

### Phase 1 — shared experience foundation (2–3 engineering weeks)
Deliverables:
- Bengali design tokens and shared accessible components.
- One mobile/desktop navigation and grouped service directory.
- Homepage task cards and clear service landing pages.
- Common loading/empty/error/offline/success components.
- Analytics events for task start/completion/failure with privacy limits.

Exit criteria:
- Public navigation and top 10 user tasks pass on 320/360/390px.
- No critical action hidden by sticky/cookie elements.
- All labels have Bangla copy and accessible names.

### Phase 2 — account and role profile foundation (2–4 engineering weeks)
Deliverables:
- Canonical role registry and alias map.
- Role card overview under account.
- Per-role profile read/edit experiences.
- Role application/verification status.
- Additive database migration only after data map and policy review.
- Membership provenance and status design; self-service cannot grant privileged roles.

Exit criteria:
- User A cannot read/update User B role profile.
- User cannot self-approve seller/transport/employer/expert/admin.
- Updating one role does not mutate another role.
- Existing listings/orders/history remain intact.

### Phase 3 — critical commerce and service journeys (3–5 engineering weeks)
Prioritize:
1. Signup/login and account recovery.
2. Buyer browse/cart/checkout/order tracking.
3. Harvest listing and seller application.
4. Marketplace seller product submission and moderation.
5. Plant Market seller/product/order journey.
6. Buyer demand and custom/bulk order.
7. Transport request/provider journey.
8. Job seeker/employer journey.
9. Farm and crop support journeys.

Exit criteria:
- End-to-end happy path and negative path tests for each critical flow.
- Payment callbacks and order state transitions are idempotent.
- Role/owner/grant checks pass at UI, API, and RLS levels.

### Phase 4 — remaining services and content (2–4 engineering weeks)
- Crop tools, calculators, weather, market price, learning, garden, Green Exchange, impact, articles.
- Shared page templates and consistent empty/error states.
- Remove duplicate entry points while retaining legacy URLs via redirects.

### Phase 5 — performance, accessibility, and field testing (2–3 engineering weeks)
- Low-end Android and weak-network testing.
- Keyboard, screen-reader, zoom, contrast, reduced-motion checks.
- Image/JS performance and caching.
- Rural user testing (5–8 users per round), observe without coaching.

### Phase 6 — controlled release and monitoring (1–2 engineering weeks)
- Preview environment QA and regression.
- Staged rollout behind flags.
- Monitor task completion, failed submissions, support calls, API errors, performance, and authorization denials.
- Rollback plan tested.
- Production migration/deploy only with explicit approval.

**Estimate note:** These are planning ranges, not a delivery promise. Actual duration depends on engineering capacity, test coverage, legacy data quality, third-party integrations, and approval turnaround. Phases can overlap only after dependencies are clear.

## 10. Testing architecture

### Test layers
- Unit: role registry, alias normalization, validation, state transitions, price/quantity calculations.
- Component: keyboard/focus, form errors, loading/empty/error/success, responsive behavior.
- Integration: server actions, APIs, Supabase policies, storage upload permissions.
- Authorization: positive and negative tests for every role, grant, owner, and admin boundary.
- E2E: signup/login, add role, edit role, buy, sell, order, apply job, transport request.
- Visual/responsive: 320, 360, 390, 430px; tablet/desktop; 200% zoom.
- Accessibility: keyboard, screen reader, contrast, labels, reduced motion.
- Resilience: offline, slow network, timeout, duplicate submit, refresh mid-form, session expiry.
- Field usability: first-time users, older users, women, farmers, buyers, sellers, workers, job seekers.

### Minimum role security scenarios
- A user selecting `marketplace_seller` cannot publish or activate a listing without approval/grant.
- A user cannot insert/update own membership as admin or another protected role.
- A user cannot edit another user's role profile or verification file.
- A user with farmer membership cannot access seller-only actions unless separately authorized.
- Paused/suspended role cannot perform protected actions.
- Removing a role does not erase financial or operational history.
- Admin action is audited and scoped; admin UI visibility alone is never authorization.

### Success measures
Track by task and device class:
- Task completion rate.
- Median time to complete.
- Wrong turns/backtracks.
- Validation and network errors.
- Abandonment point.
- Help/phone requests.
- Repeat task completion without assistance.
- Authorization denials and unexpected grants.

Set numeric targets only after baseline measurement; do not invent targets before collecting data.

## 11. Feature flags, migration, rollback

- Add flags for new navigation, account role cards, role profile edit, and each migrated journey.
- Keep old routes available while new route is tested.
- Use additive schema changes first; backfill in batches with counts and reconciliation.
- Never drop legacy columns/tables in the same release that introduces replacements.
- For each migration, document preconditions, lock impact, expected row counts, validation query, rollback/forward-fix, and owner.
- If rollback occurs, keep new records readable and avoid destructive reverse migrations.
- Use Preview and staging data; never test by modifying real production users/orders.

## 12. Ownership and workstreams

| Workstream | Responsible discipline | Main output |
|---|---|---|
| Product/service taxonomy | Product + rural research | Task map, role definitions, priority |
| UX/content | UX + Bengali content | Wireframes, language guide, task flows |
| Frontend | Next.js engineering | Navigation, components, role UI, forms |
| Backend | API/domain engineering | Services, validation, workflow transitions |
| Database/security | Supabase engineering | Schema, RLS, grants, migrations |
| QA/accessibility | QA + accessibility | Test suites and release gates |
| Field research | Product + local facilitators | Observed usability evidence |
| Operations | Release owner | Flags, monitoring, rollback |

## 13. Required decisions before implementation

1. Confirm canonical role taxonomy, especially whether crop seller, marketplace seller, and plant seller are separate profiles or separate capabilities under a broader seller identity.
2. Confirm which roles are self-selectable and which require application/approval.
3. Confirm whether buyer and farmer should be default role suggestions or optional.
4. Confirm which profile fields are public, private, or transaction-only.
5. Confirm whether two cart systems are to be unified or remain separate with explicit explanation.
6. Confirm who can review role applications and what evidence each role requires.

## 14. Non-goals and guardrails

- Do not delete services just to reduce visual clutter.
- Do not grant seller/admin/financial permissions through signup role selection.
- Do not combine separate transaction domains without data ownership and accounting review.
- Do not collect NID, precise location, or extra identity data without necessity.
- Do not merge draft PRs, apply production migrations, deploy, change secrets, or modify production data without explicit approval.
- Do not mark the project “fully audited” until authenticated and field tests are complete.

## 15. Definition of done

The rural-first redesign is done only when:
- A first-time user can identify the right task from the homepage without help.
- Every critical service has a plain-language entry and clear next step.
- One account can manage multiple independent role profiles.
- Role identity, verification, and permissions are distinct and enforced server-side/RLS.
- Core buy/sell/job/transport/farm tasks complete on low-cost mobile devices.
- Errors and weak connectivity do not erase entered data.
- Critical authorization, privacy, accessibility, and regression tests pass.
- Rural-user sessions show independent task completion, not just positive opinions.
- Preview is signed off and production rollout is separately approved.
