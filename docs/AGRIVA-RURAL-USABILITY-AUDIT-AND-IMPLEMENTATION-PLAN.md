# AGRIVA Rural Usability Audit & Implementation Plan

**Audience:** Bangla-first rural users, including first-time smartphone users and people with limited reading confidence  
**Review date:** 3 December 2026  
**Baseline:** Repository route/component inspection on `cleanup/agriva-navigation-and-duplicate-audit` at `7f7eb4e9d78957f18d1c585e6f7b0f2e7d32a338`, plus a limited public-page source review.  
**Status:** Initial evidence-based audit and phased plan. Authenticated workflows, real device testing, screen-reader testing, and end-to-end browser observations remain to be completed.

## 1. Product goal

A farmer should be able to answer three questions without needing technical knowledge:

1. **আমি কী করতে পারব?** (buy/sell, learn, find help)
2. **এখন কী করতে হবে?** (one clear next action)
3. **কাজটি ঠিকমতো হয়েছে কি?** (clear confirmation and next step)

Design for a low-cost Android phone, intermittent/slow mobile data, Bangla-first reading, limited familiarity with forms, and shared/family devices. Do not assume every user can read long instructions, type quickly, understand English labels, use maps/GPS, or upload documents.

## 2. Initial findings (code evidence)

### P0 — Navigation and task discovery

- The product has many top-level service areas and separate route families: Marketplace, Plant Market, Sell Harvest, Buyer Demands, Transport, Jobs, crop tools, Garden, Green Exchange, and multiple seller centres. This breadth is valuable but increases choice overload for first-time users.
- The header contains a primary navigation, secondary “More services” dropdown, mobile drawer, search, language switch, login/signup, dashboard, and a prominent sell-harvest action. This is a lot of navigation concepts to learn before a user starts a task.
- Plant Market currently exposes several English-heavy actions together: “Plant Seller হন”, “Seller Dashboard”, “Plant Cart”, and “Green Exchange”. Marketplace also uses “AGRIVA MARKETPLACE” and “Seller Dashboard”. The distinction between Plant Seller and Marketplace Seller is not self-explanatory.
- Homepage quick links include only a subset of the platform's tasks. There is not yet a clearly evidenced first-time “আমি কৃষক / আমি ক্রেতা / আমি গাছ বিক্রি করি / আমি কাজ খুঁজি” task chooser.

**Change:** Reorganize around user goals, not internal modules. Use 4–6 large task cards with familiar Bangla labels; move specialist/less-used tools under “আরও সেবা”. Keep technical module names secondary.

### P0 — Language and comprehension

- English product vocabulary remains visible in Bangla flows: “Plant Seller”, “Seller Dashboard”, “Plant Cart”, “Marketplace Seller Centre”, “Personal Dashboard”, “Latitude”, “Longitude”, “CV”, and “GPS”.
- Some pages explain workflows in long paragraphs. For example, Buyer Demands, Transport, and Jobs contain multi-clause explanatory copy and detailed guidance before/around the actual task.
- The Jobs search form exposes Latitude and Longitude fields to ordinary visitors. Those are technical concepts; a rural job seeker should not need coordinates to find local work.

**Change:** Use plain spoken Bangla first; explain unavoidable terms in Bangla. Hide advanced location fields behind an optional “ম্যাপে নিজের জায়গা বাছুন” action, and make district/upazila the default. Replace acronyms with short explanations.

### P1 — Text size and visual hierarchy

- Several high-visibility labels are authored at 9–11px (e.g. marketplace/Plant Market eyebrow labels and small homepage helper text). These are decorative, but they compete with readability and are unnecessary for completing a task.
- Some mobile hero copy uses 12px text. On low-resolution, older Android devices this can be hard to read.
- Several service cards combine an icon, title, and a second line of helper text; this pattern is useful, but should be standardized with larger body text and consistent action placement.

**Change:** Set a minimum practical body size of 16px for task instructions and field labels; helper text generally 14–16px. Decorative eyebrow text should not carry important meaning. Use consistent heading, spacing, contrast, and button styles.

### P1 — Forms and user confidence

- The login flow supports email and phone methods, but the phone path, OTP error handling, and account recovery need real-device task testing.
- Signup is a client-rendered experience; its exact field count, validation, and help affordances were not fully audited in this pass.
- Seller onboarding, Plant Seller application, product entry, harvest posting, buyer demand, transport requests, and job posting are separate journeys. They need one consistent form pattern and progress feedback.

**Change:** Break long forms into short steps; ask only what is needed now; show examples beside fields; use camera/photo selection with clear guidance; preserve drafts; explain why sensitive data is requested; show a clear review screen before submission; make errors specific and say how to fix them.

### P1 — Location and device assumptions

- Jobs page exposes latitude/longitude as normal search filters.
- Some location-based features and maps may assume precise location permission, accurate GPS, or a map-capable device.
- The code has responsive/mobile navigation and a skip link, but a code-level presence does not prove usability on real low-cost devices.

**Change:** Make district and upazila the normal route. GPS is optional and must never block a core task. Provide manual location selection and a no-map fallback.

### P1 — Role and seller access clarity

- Dashboard role cards are based on role memberships, while Plant Market and Marketplace seller access are permission/grant based. The interface must not make an approved seller guess which dashboard or module contains their products.
- Seller product entry and Plant Seller access have had mismatched authorization gates. This is both a usability and reliability concern: users can be approved but still unable to act.

**Change:** One “আমার বিক্রি” entry point that detects approved seller permissions and routes to the correct seller workspace. Clearly distinguish “আবেদন করুন”, “অনুমোদনের অপেক্ষায়”, “অনুমোদিত—পণ্য যোগ করুন”, “সংশোধন প্রয়োজন”, and “অনুমতি স্থগিত”. Keep server-side authorization authoritative.

### P2 — Help, trust, and recovery

- Contact page offers phone, WhatsApp, and email links. It should also offer contextual help beside high-friction tasks.
- There is no code evidence yet of a consistent help affordance on every critical form or a shared, plain-language error/empty-state standard.

**Change:** Add “এখানে কী লিখব?” help beside confusing fields, examples, short step illustrations, and a persistent support link. Every error should explain what happened, what the user can do, and how to contact support. Never expose raw technical errors.

## 3. Recommended experience architecture

### Homepage: start with the person's goal

Primary cards:
1. **আমি কৃষক** — ফসলের দাম, ফসল বিক্রি, ক্রেতার চাহিদা, কৃষি পরামর্শ
2. **আমি পণ্য কিনতে চাই** — বীজ, সার, যন্ত্র, গাছ ও চারা
3. **আমি বিক্রি করতে চাই** — ফসল বিক্রি / কৃষিপণ্য বিক্রি / গাছ-চারা বিক্রি
4. **আমি কাজ খুঁজছি** — নিজের এলাকার কৃষি কাজ
5. **আমি পরিবহন চাই** — ফসল আনা-নেওয়ার গাড়ি
6. **আমি কৃষি শিখতে চাই** — সহজ গাইড, রোগ ও আবহাওয়া

Use illustrations/icons only as reinforcement; each card must have a plain Bangla title and one clear action.

### Navigation

- Keep a small persistent set: **হোম**, **কেনাকাটা**, **বিক্রি**, **কৃষি সহায়তা**, **আমার কাজ**.
- On mobile, use a short bottom bar for the 4–5 most frequent tasks; move specialist links into “আরও সেবা”.
- “আমার কাজ” opens a personalized task list: pending application, draft, order, product, buyer response, or job application.
- Use the same name for the same thing across all pages. Do not mix Plant Seller / Seller Dashboard / Seller Centre labels.

### Form design standard

Every form should:
- Start with one sentence explaining what the form does and approximate time required.
- Show progress for multi-step forms (e.g. ধাপ ১/৩).
- Use one question per row, familiar words, visible labels (not placeholder-only), and examples.
- Default to Bangla digits/labels where appropriate; accept Bangla and English numerals.
- Use select/searchable district and upazila lists instead of free typing where possible.
- Explain optional vs required fields.
- Keep drafts automatically where safe and show “খসড়া সংরক্ষিত”.
- Provide a final summary and explicit “জমা দিন” action.
- Confirm submission with a reference number and the next expected step.
- Keep errors adjacent to the field and preserve user-entered values.

### Low-bandwidth / low-cost Android

- Prioritize text and compressed images; lazy-load nonessential media.
- Avoid autoplay video and heavy animation; respect reduced-motion settings.
- Make core actions work without maps and without GPS.
- Keep the page responsive during slow network requests; show clear loading and retry states.
- Prevent accidental double-submit; keep submit button state and success confirmation clear.
- Test at 320–390px widths, 200% zoom, and slower mobile network throttling.

## 4. Prioritized implementation roadmap

### Phase 0 — Remove task blockers (P0)
1. Fix seller permissions and entry points end-to-end: Plant Market and Marketplace product add, list, orders, image upload, and status.
2. Create one “আমার বিক্রি” destination that routes by actual grants and displays approval status.
3. Fix broken links, dead ends, unexpected verification redirects, missing forms, and return-to-task after login.
4. Remove latitude/longitude from default Jobs search; keep optional map picker and manual location.
5. Standardize empty, loading, permission-denied, and error states.

**Acceptance:** approved seller can reach add-product form in at most 2 taps after login; unauthorized user sees a clear application path; no permission bypass.

### Phase 1 — Simplify the first 60 seconds (P0)
1. Rework homepage around user goals and role-based task cards.
2. Simplify header and mobile navigation.
3. Use plain Bangla labels; explain any necessary English term.
4. Standardize primary CTA text and placement.
5. Add first-use guidance for farmers, buyers, and sellers.

**Acceptance:** first-time tester can identify the correct starting point for 5 common tasks without assistance.

### Phase 2 — Make forms understandable (P1)
1. Apply common form components and validation language.
2. Simplify seller application, product add, harvest post, buyer demand, transport request, job post.
3. Add field examples, optional labels, save draft, review, and confirmation.
4. Add photo upload guidance and retry/size help.
5. Keep sensitive identity steps clearly separated and explain why each item is needed.

**Acceptance:** task completion with no moderator explanation; field error recovery preserves entered data.

### Phase 3 — Accessibility and device performance (P1)
1. Body text 16px baseline; strong contrast; 44–48px touch targets.
2. Keyboard focus, semantic labels, screen-reader announcements, error summary.
3. Avoid overlapping cookie prompt, install prompt, bottom navigation, and sticky buttons.
4. Optimize image weight, route JS, and loading states.
5. Verify Android back behavior, keyboard visibility, and scroll position.

**Acceptance:** no critical WCAG 2.2 AA failures on key journeys; no horizontal overflow at 320px; no blocking overlays.

### Phase 4 — Assisted and resilient use (P2)
1. Contextual “সহায়তা” links, phone/WhatsApp support, and simple how-to guides.
2. Optional voice guidance / read-aloud for key instructions (not voice-only).
3. Low-bandwidth mode and retryable uploads.
4. Save/resume on interrupted journeys.
5. Localized help content for common crops and market tasks.

**Acceptance:** user can recover from a dropped connection and resume without starting over.

## 5. Audit and test matrix

| User type | Critical tasks | Test conditions |
|---|---|---|
| First-time farmer | Find crop advice; check price; post harvest | Bangla only; no GPS; slow network |
| Seller | Apply; check approval; add product; upload image | Approved / pending / rejected; phone login |
| Buyer | Find product; contact seller; post demand | Small screen; low bandwidth |
| Plant seller | Apply; add plant; see order | Seller grant active; legacy profile absent |
| Job seeker | Find local job; apply | District/upazila only; no coordinates |
| Transport requester | Create request; compare offer | No map; simple location text |
| Older/low-confidence reader | Complete one task | 200% text zoom; large tap targets; read-aloud if available |

For each task record: success without help, completion time, wrong turns, field errors, abandonments, number of taps, and user's own description of confusing words. Target 5–8 participants per round across different ages and smartphone familiarity; do not infer literacy level from age or education.

## 6. Release gates

Do not ship a broad usability redesign until:
- Critical flows pass end-to-end with real permission states.
- Database/RLS and API authorization tests pass.
- Mobile QA covers at least 320px, 360px, 390px and 200% zoom.
- A Bangla-first usability round is completed with rural users.
- Accessibility checks include keyboard and actual screen-reader testing.
- Analytics measures task completion and errors without collecting sensitive personal data.
- Preview QA passes before production release.

## 7. Known limits of this initial audit

- This is not a completed usability study with rural participants.
- Authenticated pages were not accessed or submitted during the public-page review.
- No physical low-end Android device was available for this source pass.
- Actual screen-reader speech, keyboard-only task completion, mobile data throttling, and camera upload behavior remain unverified.
- Browser review findings are pending; the initial findings above are based on source-level evidence and should be treated as hypotheses until validated.

## 8. Next execution sequence

1. Complete a page-by-page public and authenticated journey audit.
2. Build a route/CTA inventory and identify duplicate or contradictory destinations.
3. Fix P0 blockers and seller permission consistency first.
4. Implement homepage/navigation language simplification.
5. Standardize the five highest-use forms.
6. Run mobile and rural-user usability testing before release.


## 9. Public browser audit — observed 2 December 2026

**Method:** Read-only review of 13 public URLs at desktop 1440px and mobile 390px. No account creation/login, form submission, upload, cart, checkout, payment, cookie acceptance, or content creation. Opening the mobile menu was the only UI-state interaction.

### Confirmed browser findings

| Priority | URL / evidence | User impact | Recommended change |
|---|---|---|---|
| P0 | [Marketplace](https://agriva.com.bd/marketplace): fixed privacy panel about 366×319px on a 390px viewport; sticky header, category bar and bottom nav can also be present | Overlay competes with product actions and navigation | Replace with compact dismissible Bangla banner; verify stacking on catalog/product/seller pages |
| P0 | [Sell on Plant Market](https://agriva.com.bd/sell-on-plant-market), homepage “বিক্রি শুরু করুন”, “ফসল বিক্রি”, Marketplace and Plant Market seller paths lead to separate journeys | Farmer cannot tell which seller route matches crops, goods, seeds, plants | Present three explicit choices: “ফসল বিক্রি”, “বীজ/পণ্য বিক্রি”, “গাছ/চারা বিক্রি”; each with checklist and one CTA |
| P0 | [Buyer Demands](https://agriva.com.bd/buyer-demands) remains at “চাহিদা লোড হচ্ছে...” with dash counts; [Farms](https://agriva.com.bd/farms) shows “Loading your farm workspace…” beside “My farms 0” | User cannot tell slow network, empty result, or broken page apart | Add timeout, plain Bangla status, retry button, and explicit empty state |
| P1 | Mixed labels include “Add to Cart”, “Buy Now”, “Custom”, “Seller Dashboard”, “Plant Cart”, “Marketplace Seller”, “CV Builder”, “Cookie Policy”; some controls are 11–12px | Low-confidence readers may not understand actions; small labels are hard to read | Translate action labels; use 14–16px minimum for controls and 16px for task instructions |
| P1 | Duplicate global search forms and nameless file inputs for image search; on mobile a header search submit can be effectively 1×1px while the visible search is elsewhere | Search affordance is inconsistent and may be inaccessible | Keep one named search field; make image search a clearly explained optional action |
| P1 | [Plant Market](https://agriva.com.bd/plant-market/cart) uses a separate Plant Cart while global cart is [ /cart ](https://agriva.com.bd/cart) | Users may lose track of their purchases | Unify carts, or clearly explain the separation before adding items |
| P1 | [Signup](https://agriva.com.bd/signup) shows eight role cards before account action; inspected account fields had blank name attributes and form method GET | Too much choice before signup; GET can expose credentials in URL if native submission is used | Ask minimum account details first, defer role selection, require consent in UI and validation, use POST and named fields |

### Strengths confirmed

- Public pages are strongly Bengali and the 390px samples had no horizontal overflow.
- Product details show useful quantity, unit, stock, subtotal and delivery charge information. Example: [Black Rice Seed](https://agriva.com.bd/marketplace/black-rice-seeds) shows ৳500/kg, 96kg stock and ৳135 delivery for one kg.
- Key mobile tap targets were generally around 40–56px.
- Mobile menu has direct login and registration links.
- Contact page exposes phone, WhatsApp and email support and warns users not to send passwords, OTPs or full card details.
- Homepage offers a broad set of services, though the number of choices should be reduced for first-time users.

### URLs visited

- [Homepage](https://agriva.com.bd/)
- [Plant Market](https://agriva.com.bd/plant-market)
- [Marketplace](https://agriva.com.bd/marketplace)
- [Sell on Plant Market](https://agriva.com.bd/sell-on-plant-market)
- [Sell Harvest](https://agriva.com.bd/sell-harvest)
- [Contact](https://agriva.com.bd/contact-us)
- [Login](https://agriva.com.bd/login)
- [Signup](https://agriva.com.bd/signup)
- [Buyer Demands](https://agriva.com.bd/buyer-demands)
- [Farms](https://agriva.com.bd/farms)
- [Black Rice Seed](https://agriva.com.bd/marketplace/black-rice-seeds)
- [Costus Igneus](https://agriva.com.bd/plant-market/costus-igneus-24b08b2c)
- [Marketplace seed category](https://agriva.com.bd/marketplace/seed)
- [Plant Cart](https://agriva.com.bd/plant-market/cart)
- [Global Cart](https://agriva.com.bd/cart)

### Revised audit limitations

The public browser pass is now complete, but authenticated workflows remain untested: login, signup submission, OTP, uploads, cart, checkout, payment, seller applications, farm creation, and posting forms. There was no physical low-end Android device, screen-reader session, keyboard-only session, or throttled-network test. Browser findings above are reproducible public-page observations; source-level observations elsewhere in this document remain to be verified against the live UI where noted.
