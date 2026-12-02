# AGRIVA: Full rural-first usability audit and role-profile redesign

**Status:** Audit and implementation specification; not a release approval.
**Audience:** Product, design, engineering, QA, and field testers.
**Primary user:** A rural Bangladeshi person using a low-cost Android phone, limited data, and little confidence with long text or English.

## 1. Product outcome

A first-time visitor should be able to answer, without training:

1. What can I do here?
2. Which button should I press next?
3. Did my work finish, and what happens now?

Design for people who may share a phone, have intermittent connectivity, use voice/visual cues more comfortably than long text, or not know their exact GPS location. Never assume literacy, English fluency, typing confidence, or GPS access.

## 2. Evidence and audit limits

### Previously observed public-site findings
A read-only browser review previously covered the homepage, Plant Market, Marketplace, seller entry pages, contact, login/signup, Buyer Demands, Farms, product details, and both cart routes at desktop and 390px mobile widths.

Observed:
- The site is strongly Bengali and responsive, but it exposes many separate routes and seller entry points.
- Seller journeys are fragmented across crop selling, Marketplace selling, and Plant Market selling.
- The cookie/privacy panel can occupy a large part of the 390px mobile viewport and compete with primary actions.
- Buyer Demands can remain on a loading message without a useful retry/error/empty state.
- Farms can remain on a loading message beside an empty count, without explaining what to do next.
- Some action labels remain English (for example Add to Cart, Buy Now, Seller Dashboard, Plant Cart, Marketplace Seller).
- Search UI has duplicate/unclear entry points; image search controls need a clear accessible name.
- Plant Market cart and general Marketplace cart are separate routes and need a clear explanation or a unified cart.
- Signup asks users to process many role choices before account creation; form semantics and field naming need review.
- Product detail pages have useful information such as quantity, unit, stock, subtotal, and delivery.
- Contact page provides phone/WhatsApp/email and warns users not to share passwords or OTPs.
- No horizontal overflow was seen in the 390px sample; common tap targets were generally around 40–56px.

### Code-level findings from the current main branch
- A multi-role foundation already exists: `user_role_memberships`, `profiles.selected_roles`, and `update_my_role_memberships()`.
- `/profile` currently lets a user select multiple roles, but it is mainly a role picker; it does not yet provide a clear, independent profile/workspace for each role.
- `/dashboard` renders role cards and links, but mixes multiple role names/legacy aliases (seller/reseller, transport/transport_provider, student/educator, expert/agriculturist).
- Several role dashboard destinations check legacy `profiles.role` rather than consistently using role membership and/or verified grants. This can make a role appear selected while its destination denies access.
- Seller verification/permission grants are distinct from choosing a self-service role. Selecting “seller” must never grant listing, moderation, payment, or other privileged permissions.
- Seller workflows and data are spread across multiple route families and legacy tables. They must be mapped before merging or replacing them.

### Not yet verified
Authenticated tasks (signup submission, OTP, role application approval, profile editing, product/farm/job creation, uploads, orders, checkout, payments, and role-specific permissions) were not submitted or exercised. Keyboard-only, screen-reader, low-end Android hardware, and throttled-network tests also remain required. A fresh expanded browser audit attempt did not complete, so do not treat the previous public sample as a complete route-by-route sign-off.

## 3. One simple site structure

Keep all existing services, but stop showing every service at the same visual level.

### Main navigation (mobile and desktop)
- **হোম**
- **কেনাকাটা**
- **বিক্রি**
- **কৃষি সহায়তা**
- **আমার অ্যাকাউন্ট**

Use the same labels and destinations everywhere. Move rare tools, policies, and institutional pages into “আরও”.

### Homepage: ask what the visitor wants to do
Show six large task cards first:
- আমি কৃষক — খামার ও ফসলের কাজ
- আমি পণ্য কিনতে চাই — বীজ ও কৃষি উপকরণ
- আমি ফসল বিক্রি করতে চাই — ফসলের খবর দিন
- আমি কাজ খুঁজছি — কাজ ও চাকরি
- আমার পরিবহন দরকার — ফসল আনা-নেওয়া
- আমি কৃষি শিখতে চাই — সহজ কৃষি পরামর্শ

Below them, group the remaining services into short, named groups. Do not delete services merely to simplify the page.

### Service groups
- **কেনা-বেচা:** কৃষি উপকরণ, বীজ, গাছ/চারা, ফসল বিক্রি, ক্রেতার চাহিদা, পাইকারি অর্ডার.
- **খামার ও ফসল:** আমার খামার, রোগ চেনা, আবহাওয়া, ফসলের সময়সূচি, মাটি ও সার, ফসল বাছাই.
- **হিসাব ও বাজার:** বাজারদর, চাষের খরচ, লাভের হিসাব.
- **কাজ ও শেখা:** চাকরি, CV, প্রশিক্ষণ, কৃষি লেখা.
- **সহায়তা:** পরিবহন, যোগাযোগ, অভিযোগ/সহায়তা.

Every card must say what happens after pressing it. Avoid abstract labels such as “Tools”, “Custom”, “Dashboard”, “RFQ”, and “CV” without a plain-language explanation.

## 4. Individual role profiles under one account

### User experience
One person has one login/account. Under **আমার অ্যাকাউন্ট → আমার পরিচয় ও কাজ**, show each enabled role as its own card:
- কৃষক পরিচয়
- ক্রেতা পরিচয়
- ফসল বিক্রেতা পরিচয়
- বীজ/কৃষি পণ্য বিক্রেতা পরিচয়
- গাছ/চারা বিক্রেতা পরিচয়
- পরিবহন সেবাদাতা পরিচয়
- চাকরিপ্রার্থী পরিচয়
- নিয়োগদাতা পরিচয়
- কৃষি শিক্ষার্থী/প্রশিক্ষক/বিশেষজ্ঞ পরিচয়
- ছাদবাগান পরিচয়
- রিসেলার পরিচয় (only if still supported)

Each card has its own **দেখুন**, **তথ্য বদলান**, and **কাজের জায়গায় যান** actions. Show status plainly: “তথ্য পূরণ হয়নি”, “অনুমোদনের অপেক্ষায়”, “চালু”, “সংশোধন দরকার”, or “সাময়িক বন্ধ”. A person can edit one role without changing their other role profiles.

### Data and permission rules
- Keep a single Supabase Auth user and one canonical account identity.
- Treat `user_role_memberships` as the list of role identities the user may maintain; keep legacy `profiles.role` only as a compatibility field until all consumers are migrated.
- Add a typed, owner-scoped role-profile model only after mapping existing role-specific tables. Prefer typed tables for sensitive/transactional data; do not put orders, payments, verification documents, or private identity data in a generic JSON blob.
- Use one role-profile record per (user_id, role), with explicit status and timestamps; use dedicated fields/tables for each role's profile details.
- Role selection is not approval. Seller, transport-provider, employer, expert, and any regulated/verified capabilities must continue to require their separate review/grants.
- Never allow a client to grant itself admin, seller approval, verification, payout, moderation, or privileged module permissions.
- RLS must enforce owner-only reads/updates; administrators may access only through audited administrative policies.
- Removing a role must not silently delete orders, listings, payment history, verification history, or other legally/operationally important records. Disable/hide the role profile and preserve history.
- Normalize aliases in one shared role registry. Do not maintain multiple competing role lists in page components.

### Migration approach
1. Inventory every existing role table, status, API, RLS policy, and route.
2. Define a canonical role registry and alias map.
3. Backfill role-profile records from existing data without losing ownership or status.
4. Add owner-scoped read/update policies and negative authorization tests.
5. Add profile cards and per-role edit pages.
6. Migrate role dashboards to membership + approval/grant checks.
7. Keep compatibility redirects until analytics and support confirm the new paths work.

## 5. Language and visual rules

- Bengali first. Prefer familiar words: “কেনার ঝুড়ি” instead of Cart, “আমার বিক্রির পণ্য” instead of Seller Dashboard, “চাকরির জীবনবৃত্তান্ত” instead of CV.
- One action per button. Use verbs: “দাম দেখুন”, “পণ্য যোগ করুন”, “তথ্য সংরক্ষণ করুন”, “আবেদন পাঠান”.
- Body and form text at least 16px where practical; helper text should not fall below 14px. Large headings may be larger.
- Touch targets at least 44×44px with spacing between adjacent actions.
- Use one clear primary button per screen; secondary actions must look secondary.
- Use familiar icons plus text. Never rely on colour or icon alone.
- Show examples next to fields: “যেমন: ২০ মণ”, “যেমন: দিনাজপুর সদর”.
- Mark required and optional fields explicitly.
- Avoid unexplained abbreviations and English-only status messages.
- Keep language consistent across header, cards, forms, notifications, and confirmation screens.

## 6. Forms and task flows

- Break long forms into short steps with a visible progress indicator: ১/৩, ২/৩, ৩/৩.
- Ask only what is needed to complete the current task.
- Use district/upazila selectors before asking for GPS. GPS is optional, never a blocker.
- Use numeric keypad for phone, quantity, and price.
- Offer photo upload as optional where possible, explain file size and show upload progress.
- Preserve typed values after validation or network errors.
- Confirm before irreversible actions; prevent duplicate submissions.
- Show a plain-language success screen: what was saved, who can see it, and what happens next.
- Keep drafts when the user leaves or loses connection.

## 7. Loading, empty, and error states

Every data-driven page must have all four states:
- Loading: short Bangla message and visible progress.
- Empty: explain why the list is empty and show the next useful action.
- Error/offline: say data could not be loaded, offer “আবার চেষ্টা করুন”, and preserve entered data.
- Success: confirm the action and show the next step.

Never leave an indefinite spinner or “Loading…” message without timeout, retry, or recovery. Avoid exposing browser console, database error codes, or stack traces to ordinary users.

## 8. Performance and accessibility

- Prioritize low-cost Android and weak 3G/4G.
- Compress responsive images, lazy-load below-the-fold media, avoid autoplay, and reduce large client bundles.
- Keep the page useful when optional scripts or analytics fail.
- Test widths 320, 360, 390, 430px and 200% zoom.
- Verify keyboard focus, semantic labels, screen-reader names, error announcements, and reduced motion.
- Check sticky headers, cookie/privacy panels, mobile bottom navigation, and floating buttons do not cover forms or primary actions.
- Provide a clear offline/retry state; do not require location permission to browse.

## 9. Route and task audit inventory

Audit every route from the actual Next.js app tree and navigation, grouped by:
- Public pages: home, about, contact, policies, help, blog.
- Authentication: signup, login, password recovery, verification.
- Account: profile, dashboard, role profiles, notifications, saved items.
- Buying: Marketplace, Plant Market, search, detail, carts, orders, custom/bulk order.
- Selling: crop listing, Marketplace seller, Plant Market seller, product edit, orders, seller applications and seller status.
- Farming: farms, crop health, weather, calendar, soil/fertilizer, crop choice, calculators.
- Jobs: job search, job detail, CV, employer posting and applications.
- Logistics: transport request, provider listing, booking and provider profile.
- Learning: learn, articles, student, educator, expert.
- Community/green services: garden, Green Exchange, impact and other public community tools.
- Admin: access controls, moderation, seller lifecycle and content tools (staff-only; not part of public navigation).

For each route record: purpose, user type, entry point, exit/next step, mobile layout, Bangla clarity, form fields, loading/empty/error states, authorization rule, data table/API, and test status.

## 10. Delivery plan and release gates

### P0 — safety and dead ends
- Resolve seller route/permission mismatches.
- Fix indefinite loading and missing empty/error/retry states.
- Verify every primary navigation link and form destination.
- Clarify or unify cart behavior.
- Ensure all role dashboards agree with membership and grants.

### P1 — first-time experience
- Homepage task cards and grouped service directory.
- One consistent Bengali mobile navigation.
- One account dashboard with clear role cards.
- Simplify signup and role selection; defer optional roles until after account creation where appropriate.

### P2 — individual role profiles
- Role registry and alias normalization.
- Per-role profile pages and edit forms.
- Owner-scoped RLS, audited admin access, backfill, and preservation of history.
- Clear verification/approval state separated from self-selected role.

### P3 — forms, accessibility, performance
- Short forms, examples, drafts, retry, confirmations.
- 44px targets, 16px body text, keyboard/screen reader, zoom.
- Low-bandwidth and older Android checks.

### P4 — field validation
- Test with 5–8 rural users per round, including first-time farmers, women/older users where feasible, sellers, buyers, job seekers, and transport providers.
- Measure task completion, time, wrong turns, help requests, validation errors, and abandonment.
- Do not release based only on developer review.

### Release gates
- No critical authorization/RLS regressions; test users cannot self-approve roles or access another user's role profile.
- All critical tasks pass on 320–390px screens.
- Signup, login, role activation, listing, order, and profile changes pass end-to-end tests.
- Loading/empty/error/success states exist for all data-backed journeys.
- Keyboard and screen-reader checks completed.
- Preview build and smoke tests pass.
- Production DB migration and deployment require separate explicit approval.

## 11. Immediate engineering priority

The current role system already supports multiple memberships but does not yet provide truly independent, clearly managed role profiles. Do not create a parallel role system. First inventory existing role-specific data and authorization, then extend the existing membership model with safe per-role profile records and update the account UI. The homepage-only simplification is useful but is not a full-site redesign or release-ready completion.
