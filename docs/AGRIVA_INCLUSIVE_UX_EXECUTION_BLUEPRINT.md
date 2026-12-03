# AGRIVA Inclusive UX Execution Blueprint

**Status:** Development blueprint; implementation must be staged behind reviewable draft PRs.  
**Date:** 2026-12-03  
**Product:** AGRIVA — Bangladesh-first digital agriculture platform  
**Primary objective:** Make every existing AGRIVA service easy to discover and use for first-time, low-literacy, rural mobile users as well as experienced buyers, sellers, professionals, and organizations.

## 1. Product decision

Build one unified AGRIVA platform with:
- a task-first public entry experience;
- role-aware workspaces using the existing identity and authorization model;
- an Easy Experience by default, with an optional Advanced Experience;
- a consistent Bangla-first, mobile-first design system;
- contextual help, universal discovery, activity summaries, and low-bandwidth behavior;
- all current routes, services, records, and transaction flows preserved.

This is a progressive redesign, not a replacement application. Existing Next.js App Router, Supabase Auth, APIs, database, RLS, module grants, seller verification, cart, checkout, payment, order and admin workflows remain authoritative.

## 2. Non-negotiable preservation rules

1. Do not remove or rename existing routes. If a route is ever consolidated, retain a tested redirect and preserve inbound links.
2. Do not change database schema, migrations, RLS, Auth providers, API contracts, role IDs, module grants, approval rules, payment rules, cart/checkout behavior, order creation, or order state transitions as part of UX-only work.
3. Do not create a parallel role, membership, verification, or permission system.
4. A selected role is a personalization/workspace preference, not proof of verification or permission.
5. UI visibility is not authorization. All protected operations continue to rely on existing server-side checks, ownership checks, module grants, and RLS.
6. No fake counts, sales, reviews, stock, seller badges, notification states, or activity records.
7. No production merge, deployment, production data migration, secret change, or live messaging activation without a separate explicit owner approval after release gates pass.

## 3. Inclusive experience principles

### 3.1 Bangla-first, plain-language UX
- Use familiar, short Bengali labels. Avoid internal module names and unexplained technical words.
- Put a clear action verb on every primary button: “পণ্য খুঁজুন”, “ফসল বিক্রি করুন”, “অর্ডারের অবস্থা দেখুন”.
- Pair icons with text; never rely on icon or color alone.
- Explain why sensitive or optional information is requested.
- Keep one primary action visually dominant on each screen.
- Use consistent terminology for submit, save, publish, verify, approve, reject, order, and payment.

### 3.2 Easy Experience and Advanced Experience
- Easy Experience is the default for every new visitor and account.
- Easy Experience uses larger readable type, generous touch targets, short step-by-step forms, examples, visible help, and progressive disclosure.
- Advanced Experience is an optional preference for users who want denser information, more filters, tables, shortcuts, and detailed reporting.
- Advanced Experience must not unlock or grant permissions; Easy Experience must not hide access to a service permanently.
- Store the preference locally in the browser for the first UI-only iteration. Do not add a profile column or database migration without a separately approved data design.
- The preference must work on public and authenticated routes and respect reduced-motion, keyboard, and screen-reader preferences.

### 3.3 Low-bandwidth and small-screen design
- Mobile-first layouts must work from 320px width and at 200% zoom.
- Prioritize text and essential actions before large media.
- Use responsive, compressed images and lazy-load non-critical media.
- Avoid autoplay, heavy animation, unnecessary client bundles, and blocking third-party scripts.
- Keep useful error, retry, and offline states when optional services fail.
- Never require location permission merely to browse or use core services.

### 3.4 Accessibility
- Semantic headings, landmarks, labels, keyboard navigation, visible focus, accessible names, and announced validation/errors.
- Minimum 44px touch targets; prefer 48px for primary mobile actions.
- Readable contrast and non-color status cues.
- Respect browser zoom and prefers-reduced-motion.
- Provide meaningful alt text for informative images and empty alt for decorative images.

## 4. Public entry and service discovery

### Homepage
The homepage answers three questions immediately:
1. What is AGRIVA?
2. What can I do here?
3. Where do I start?

Show a small set of task-first entry cards, not the entire service catalogue. Let visitors browse public services before asking them to sign up. Ask for login only when a protected action requires it.

### Service directory
Group all existing destinations by familiar user intent:
- কেনাকাটা: Marketplace, Plant Market, product categories and seller storefronts.
- বিক্রি: Sell Harvest, Marketplace seller, Plant Market seller and existing seller tools.
- ক্রেতার চাহিদা: Buyer Demands, bulk/custom demand and RFQ routes.
- কৃষি সহায়তা: crop disease, crop calendar, weather, market prices, learning, articles and existing advisory tools.
- কাজ ও পরিবহন: jobs, CV, employer routes and transport services.
- আমার AGRIVA: dashboard, farms, products, orders, applications, saved items, notifications, settings and support.
- আরও সেবা: remaining existing routes that do not fit the primary tasks.

The directory is a navigation layer only. Do not hide, delete, or make existing services unreachable.

### Universal search
Use the existing search route and existing search APIs as the initial source of truth. Improve labels, search suggestions, empty states, keyboard behavior, and category hints. Do not imply that unsupported entities are searchable. Any later search-index expansion needs its own source-of-truth and privacy review.

## 5. Role-aware workspace architecture

One account may use multiple workspaces. Workspace selection must be based on existing role metadata, memberships, grants, ownership, and application state. Do not infer a permission from a selected role.

| Workspace / persona | First actions to surface | Existing service families to map |
|---|---|---|
| Farmer | ফসল বিক্রি, আমার খামার, ফসল/রোগ সহায়তা, ক্রেতার চাহিদা | farms, harvest, farmer products, crop tools, weather, orders |
| Buyer | পণ্য খুঁজুন, কার্ট, অর্ডার দেখুন, চাহিদা জানান | Marketplace, Plant Market, carts, checkout, orders, Buyer Demands/RFQ |
| Marketplace seller | পণ্য যোগ, স্টক/দাম, নতুন অর্ডার, আবেদন/যাচাইয়ের অবস্থা | seller onboarding, products, inventory, seller orders, module grants |
| Plant Market seller / nursery operator | গাছ/চারা যোগ, স্টক, অর্ডার, আবেদন/যাচাইয়ের অবস্থা | Plant Market application, catalogue, products, orders and grants |
| Reseller | referral link, commission records, payout status | reseller dashboard, referral, commissions and payout workflows |
| Transport customer | পরিবহন খুঁজুন, অনুরোধ, বুকিংয়ের অবস্থা | transport discovery, booking and quotes |
| Transport provider | প্রোফাইল/যাচাই, কাজের সুযোগ, quote | transport partner profile, verification, bookings and quotes |
| Job seeker / worker | চাকরি খুঁজুন, CV, আবেদন | jobs, CV and job applications |
| Employer | নিয়োগদাতা পরিচিতি, চাকরি পোস্ট, আবেদন ব্যবস্থাপনা | employer application/grant, job posts and applicants |
| Student / educator / expert / agriculturist | শিখুন, গাইড, প্রাসঙ্গিক জ্ঞান/টুল | learn, blog, articles, crop and plant knowledge |
| Rooftop gardener | আমার বাগান, গাছ, পরিচর্যার সহায়তা | garden and existing Plant Market discovery |
| Organization / wholesaler | প্রতিষ্ঠান, RFQ/quote, products/orders | organization membership, module grants, wholesale/RFQ and Marketplace |

Role labels and workspace destinations must be reconciled with the canonical role registry and Phase 0 role/permission inventory before implementation. Nursery seller and wholesaler are not to be invented as new privileged role IDs if the existing application models them through module grants or organization membership.

### Consistent workspace layout
Every workspace uses the same order:
1. Greeting and active workspace label.
2. One “আজকের করণীয়” primary action, only when grounded in real state.
3. Relevant status summary (real records only).
4. Three to five frequent task shortcuts.
5. Recent activity belonging to the signed-in user.
6. More services and contextual help.

When a user has multiple eligible workspaces, provide a clear workspace switcher. Switching workspace must not alter the account's grants or verification state.

## 6. Value-added UX capabilities

These additions should first reuse existing routes, data, APIs, and local browser capabilities. A feature that requires a new backend contract is deferred for separate approval.

### Smart Start
A “আপনি কী করতে চান?” entry that routes to an existing service. It may use the selected workspace as a hint but must not force permanent role selection or automatically grant access.

### Continue where you left off
Show a resume action only when a real persisted draft or safe local continuation state exists. Never claim that a form was saved if it was not. Clearly explain when uploaded files must be selected again.

### My Activity
Create a read-only, user-scoped summary of existing orders, listings, applications, bookings, and other relevant records. Respect each source's existing RLS and ownership checks. Missing/denied sources should degrade gracefully without leaking details.

### Contextual Help and Help Center
- Add short “এটি কী?” and “কীভাবে করবেন?” guidance beside unfamiliar tasks.
- Provide contextual FAQs for signup, selling, product listing, buyer demand, order tracking, payments, and verification.
- Keep support contact/report actions visible without exposing private data.
- Do not invent support response times or guarantee refunds/approval.

### Notification Center
First inventory existing in-app/SMS/email notification sources and delivery preferences. Present only real notifications with timestamps and read state. Do not fabricate a notification inbox or activate outbound messaging as part of this UX phase.

### Saved items and recently viewed
Reuse existing wishlist/favourite and analytics-safe local state where available. Do not create a second cart or duplicate order history. Clearly distinguish saved products from cart items.

### Smart empty, error, loading, and success states
Every data-backed screen should answer:
- What is happening?
- Is there any data yet?
- What can I do next?
- How can I retry or recover?

Never expose raw database errors, stack traces, tokens, or internal permission details to ordinary users.

### Bangladesh-local clarity
- Display BDT with the ৳ symbol consistently.
- Explain units and show the unit beside every quantity. Support only units already accepted by the relevant workflow.
- Use division/district/upazila/union pickers only where supported by existing data and forms.
- Make phone and address requirements explicit.
- Do not infer exact location or expose private farmer/seller addresses.

### Optional voice guidance — later experiment
A future opt-in experiment may offer short Bengali audio instructions for selected high-friction tasks. No autoplay, no voice-only instructions, and no claim that voice recognition or speech input is supported unless separately implemented and tested.

## 7. Shared design-system components

Create and reuse a small set of consistent UI patterns:
- PageHeader with plain-language title and one primary action.
- TaskCard with icon, title, short explanation and clear destination.
- RoleWorkspaceSwitcher based on existing role/grant state.
- StatusBadge with text + icon + accessible semantics.
- StepProgress for multi-step forms.
- FormField with example, helper text, required/optional label and inline error.
- EmptyState with next action.
- ErrorState with safe message and retry.
- LoadingState / skeleton with bounded, non-infinite recovery.
- ContextHelp / FAQ disclosure.
- SearchBox and FilterChips.
- ActivityList scoped to current user.
- Responsive navigation and accessible mobile menu.

Avoid introducing a new UI framework or broad dependency unless a measured need justifies it.

## 8. Implementation phases

### Phase 0 — consolidate existing work
Review and reconcile current draft work before adding duplicate components:
- Rural-first audit and architecture: PR #495.
- Role/permission inventory, role registry and navigation: PR #496.
- Master architecture: PR #465.
- Homepage/navigation/order journey: PRs #518 and #519.
- Role start hub and dashboard status work: PRs #459 and #460.
- Seller onboarding: PR #458.

Record overlapping files, branch dependencies, stale assertions, conflicts, and outstanding QA. Do not merge these automatically; each remains subject to review and its own release gates.

### Phase 1 — inclusive design foundation
- Define shared spacing, type scale, touch target, focus, status, form, empty/error and loading patterns.
- Implement the Easy/Advanced preference without changing account or permission data.
- Ensure the preference can be used on public and private routes.
- Add static regression checks for preference persistence, default mode, accessible labels and non-permission semantics.

### Phase 2 — public discovery
- Refine homepage task-first hierarchy.
- Group existing services in a discoverable service directory.
- Improve universal search and search-empty states.
- Preserve every existing route and public SEO content.

### Phase 3 — role workspaces
- Map each workspace against the canonical role registry and authorization matrix.
- Implement role-specific first actions and only show real user-scoped summaries.
- Add workspace switching without changing grants or selected role data.
- Test zero, one, multiple, pending, approved, rejected and revoked access states as applicable.

### Phase 4 — value-added UX
- Contextual help and FAQ.
- My Activity using existing read-authorized records.
- Continue where you left off only for supported drafts.
- Saved/recent items using existing sources.
- Notification center only after existing notification sources are verified.
- Low-bandwidth and offline/retry improvements.

### Phase 5 — end-to-end validation
Test every existing critical route and workflow on desktop and mobile:
- public browse and search;
- signup, login, phone verification and role selection;
- seller applications, correction/resubmission and approval;
- farmer listing and buyer demand;
- Marketplace and Plant Market catalogue, cart and checkout;
- payment and COD behavior;
- buyer/seller order views and status;
- transport, jobs, CV, learning, garden and tools;
- admin and organization boundaries;
- keyboard, screen reader, contrast, zoom, reduced motion and low-bandwidth behavior.

## 9. Release acceptance criteria

A phase is complete only when:
1. Existing route inventory has no unexplained missing destination.
2. All primary tasks are understandable in plain Bangla.
3. Easy Experience is the first-use default and Advanced Experience remains optional.
4. Workspace content reflects existing role metadata and real permissions; no selected role grants access.
5. All summaries are sourced from real, user-scoped records.
6. Loading, empty, error, retry and success states are present for critical data-backed journeys.
7. Mobile layouts work at 320px, 360px, 390px, 430px and 200% zoom.
8. Keyboard and screen-reader checks pass for critical flows.
9. Automated quality, API/RLS integration, and authenticated E2E tests pass on the exact commit.
10. Preview build is ready and manual desktop/mobile browser QA is completed. If browser/device access is unavailable, report that gap explicitly; do not claim visual QA.
11. No critical security, payment, order, seller approval, or data-integrity regression exists.
12. Production release remains blocked until the owner separately approves it.

## 10. Delivery and rollback policy

- Work in isolated feature branches and draft PRs.
- Keep PRs small by user journey and shared component.
- Prefer additive UI changes; do not make destructive route or data changes.
- Keep a route/feature preservation checklist with every PR.
- If a UX change causes regression, revert the UI commit or disable the presentation feature; do not attempt an emergency database or permission rewrite.
- Preview and automated tests are not a substitute for authenticated field usability testing with rural users.
- No production merge or deployment is included in this blueprint.


## Notification Center — implementation readiness gate

### Current-state audit
- The repository currently contains an **admin-only** order notification experience in `components/admin/shell/OrderNotificationBell.tsx`.
- Its feed is `/api/admin/recent-orders`, protected by the existing `orders.read` admin capability. It is not a customer, seller, farmer, transport-provider or job-seeker notification API.
- The current admin bell polls the admin feed and stores its seen cursor in that browser profile. This must not be repurposed for non-admin users.
- No general user notification inbox route, recipient-scoped notification event table, or cross-module user notification producer was found in the current route/source inventory.

### UX target
- One "আমার আপডেট" inbox for order status, seller application review/correction, transport quotes/bookings, buyer-demand responses and job application updates.
- Each item must identify the affected service and link to the existing authoritative record page.
- Read/unread, category filters, clear empty/error states and optional browser alerts.
- Bangla-first, short messages, low-bandwidth polling with backoff, and no blocking modal.

### Backend/security gate before implementation
This feature requires an explicit additive backend scope and security review before code is written:
1. Define event producers and a stable event catalogue per existing module; never infer an event from a UI-only status.
2. Use a recipient-scoped event model with immutable event identity, recipient user ID, event type, entity reference, created time, read time and deduplication key.
3. Server-side service-role producers only; end users must never write arbitrary notification events.
4. RLS must allow a user to read/update only their own read state; admins must use existing capability checks and must not gain cross-user access through the inbox.
5. Notification text must avoid NID, phone, address, payment credentials, private evidence URLs or other sensitive payloads. Deep links must re-check the existing record authorization.
6. Define retention, duplicate suppression, delivery retry/backoff, browser-permission opt-in and offline behavior before adding push or polling.
7. Test every event producer, recipient isolation, RLS, deep-link access and no-duplicate behavior against local Supabase.

**Do not build a mock inbox or reuse the admin endpoint for ordinary users.** Until the additive event model is separately approved, the UX-only substitute is the role-aware My Activity hub, which links to existing authoritative record pages without inventing notification data.
