# AGRIVA Plant Market — Final Design Specification
## Premium Botanical · বাংলা-প্রধান · Mobile-first

**Status:** Final design direction selected; implementation specification for owner review  
**Branch:** `feat/marketplace-plant-market-mobile-ux`  
**Scope:** Plant Market storefront only. Marketplace remains a separate shopping journey. Account and core commerce backend remain shared.  
**Approved direction:** Premium Botanical visual style + Bangla-first language.  
**Reference inspiration:** Charulata-style premium botanical retail patterns, without copying its brand assets, copy or proprietary design.

---

## 1. Product and experience vision

Plant Market should feel like a carefully curated botanical boutique—not a generic multi-vendor marketplace.

The experience should communicate:
- গাছ বাছাই করা সহজ, কেনা সহজ।
- গাছের বাস্তব ছবি, দাম, মজুত ও পরিচর্যার তথ্য স্পষ্ট।
- অপ্রয়োজনীয় ভিড় ছাড়া শান্ত, প্রাকৃতিক ও premium visual experience।
- বাংলা প্রধান; প্রয়োজনীয় botanical name, বৈজ্ঞানিক নাম ও common English terms সহায়ক হিসেবে।
- Mobile-first browsing and checkout, with a polished desktop layout.
- AGRIVA remains the parent brand; Plant Market is a distinct storefront.
- Marketplace is accessible as a separate destination, never mixed into Plant Market cart or category browsing.

### Design principles

1. **Botanical, not rustic:** refined editorial photography and warm natural surfaces; avoid craft-market clutter.
2. **Product first:** image, name, price, stock and purchase action are easy to find.
3. **Trust through evidence:** display only verified seller, review, stock, delivery and policy facts.
4. **Bangla clarity:** simple Bangla labels and instructions; avoid awkward literal translations.
5. **Progressive detail:** show key buying information first; detailed plant specifications below.
6. **Consistent commerce:** visual changes must not alter pricing, stock, seller permissions, cart, checkout or order logic.
7. **Accessible calm:** readable contrast, comfortable spacing, keyboard access and restrained motion.

---

## 2. Brand and visual direction

### 2.1 Brand hierarchy

- Primary brand: AGRIVA.
- Storefront descriptor: PLANT MARKET / প্ল্যান্ট মার্কেট.
- Header lockup: compact AGRIVA wordmark followed by a clear “Plant Market” descriptor.
- Use the full tagline lockup in the footer or selected brand/editorial moments, not in every compact header.
- Do not create a new logo or separate visual identity that competes with AGRIVA.

### 2.2 Colour system

Use the existing AGRIVA tokens as the source of truth. Botanical surfaces are supporting tones, not a new primary brand palette.

| Semantic token | Source / current value | Usage |
|---|---|---|
| Brand primary | `--agriva-green: #0b6b4f` | Main CTA, active navigation, important links |
| Brand deep | `--agriva-green-dark: #064b39` | Strong headings, dark brand surfaces |
| Brand artwork deep | SVG includes `#004b32` | Logo artwork; do not recolour logo casually |
| Brand accent | `--agriva-gold: #c99a3e` | Small highlights, selected details, never large blocks |
| Botanical cream | Existing Plant Market warm cream family `#f7f5ed` / `#f7f6ef` | Editorial backgrounds, image wells |
| Soft sage | Existing Plant Market sage family `#71865c` / `#527451` | Secondary accents, subtle labels |
| Main text | `--agriva-ink: #173629` | Body and product text |
| Muted text | `--agriva-muted: #5b6d63` | Secondary information |
| Border | `--agriva-border: #e1e9e2` | Dividers, card outlines, inputs |
| Surface | `--agriva-surface: #fff` | Product cards and forms |
| Page | `--agriva-page: #f6f8f5` | Neutral page background |
| Focus | Existing `--agriva-focus` | Visible keyboard focus |

**Implementation rule:** map these semantic roles to existing CSS variables and consolidate Plant Market hard-coded values into semantic tokens. Do not introduce a second competing green or redefine shared AGRIVA tokens without checking other storefronts. Before implementation, calculate WCAG contrast for every text/button combination.

### 2.3 Typography and language

- Primary body font stack: current AGRIVA Bengali stack, Noto Sans Bengali / Hind Siliguri with system fallback.
- Display headings: use the current restrained serif editorial treatment only for selected hero and collection headings; do not treat it as an official brand font until approved.
- Bangla is the default UI language.
- Keep English for brand names, product names where supplied, scientific names, common international terms and units where helpful.
- Product names must remain as stored; do not auto-translate or invent Bangla product names.
- Scientific names should be visually secondary and optionally italicized.
- Price format: Bangladeshi Taka with `৳`; use consistent digit formatting across all screens.
- Dates, quantities and form errors should use one consistent localization strategy.
- Use short, friendly Bangla labels; avoid decorative English-only marketing copy in key purchase actions.

Suggested UI vocabulary:
- Shop: **গাছ কিনুন**
- Categories: **ক্যাটাগরি**
- Search: **গাছ খুঁজুন**
- View all: **সব দেখুন**
- In stock: **স্টকে আছে**
- Out of stock: **স্টক শেষ**
- Add to cart: **কার্টে যোগ করুন**
- Buy now: **এখনই কিনুন**
- Cart: **আমার কার্ট**
- Checkout: **অর্ডার সম্পন্ন করুন**
- Plant care: **গাছের যত্ন**
- Reviews: **ক্রেতাদের মতামত**
- Green Exchange: preserve official feature name, with a Bangla explanation where needed.

These are proposed strings; verify tone and consistency with AGRIVA's existing Bangla terminology before release.

### 2.4 Shape, spacing, imagery and motion

- Cards: medium-soft radius, subtle border and very restrained shadow. Avoid pill-shaped everything.
- Buttons: clear hierarchy, comfortable height and consistent radius.
- Whitespace: generous on desktop; compact but not cramped on mobile.
- Product image wells: warm neutral background, consistent crop and aspect ratio.
- Photography: real product images first; botanical editorial imagery only for hero/section atmosphere. Avoid generic stock plants that misrepresent inventory.
- Keep backgrounds quiet so plant foliage and flower colours remain the visual focus.
- Motion: brief and subtle transitions; honour reduced-motion preferences. No autoplay carousels.
- Avoid large gradients, neon greens, excessive badges and decorative UI that competes with product information.

---

## 3. Navigation and information architecture

### 3.1 Desktop header

Left:
- Compact AGRIVA logo.
- “Plant Market” descriptor.

Primary navigation:
- গাছ কিনুন
- ক্যাটাগরি
- গাছের যত্ন (only link to a real existing destination/content)
- Green Exchange (existing destination)

Right:
- Search field.
- Account.
- Plant Market cart with item count.

Marketplace:
- Small, visually secondary “Marketplace” cross-link, separated from Plant Market primary navigation.

### 3.2 Mobile header and bottom navigation

Top bar:
- Compact AGRIVA + Plant Market.
- Search affordance.
- Cart icon and count.

Bottom navigation (preserve existing Plant Market mobile navigation concept):
- হোম
- গাছ খুঁজুন
- বিনিময়
- কার্ট
- আমার

Use existing destinations and route behavior. Do not add dead navigation links. Active state should be clear without relying on colour alone.

### 3.3 Route policy

- Preserve existing `/plant-market`, product detail, cart, checkout and orders routes.
- Preserve catalogue anchor `/plant-market#plant-catalogue` for the first redesign release unless a separate route is approved later.
- Search and filters should work with the existing catalogue component. URL state is desirable only if compatible with current routing and state behavior.
- Marketplace routes, category taxonomy and cart must remain separate.

---

## 4. Page specifications

## 4.1 Home — `/plant-market`

### Purpose
Create an immediate premium first impression and guide the customer to discover real products quickly.

### Desktop composition
1. Compact header.
2. Editorial hero: two-column layout, concise Bangla headline and supporting copy on the left; high-quality botanical image on the right.
3. Primary CTA: “গাছ খুঁজুন” / “গাছ কিনুন”; secondary action only if its destination exists (e.g. Green Exchange).
4. Trust/service strip only when verified facts are available.
5. Shop by category: horizontal visual category cards from actual catalogue categories.
6. Featured collection: only when products are genuinely curated or backed by a verified ranking.
7. New arrivals: only when `created_at` is reliable and ordering is correct.
8. Optional editorial care/community block linking to existing content/features.
9. Footer with support, policies, contact and Marketplace cross-link.

### Mobile composition
1. Compact top bar and search.
2. Short hero copy, one dominant CTA, then image; avoid a very tall hero that pushes products far below fold.
3. Optional verified reassurance strip.
4. Swipeable category cards with visible continuation cue.
5. Two-column product grid where card content remains readable.
6. Editorial/care links below the first product discovery sections.
7. Existing bottom navigation with safe-area padding.

### Home content rules
- Do not call arbitrary products “বেস্ট সেলার” without sales evidence.
- Do not show “নতুন এসেছে” unless dates and ordering support it.
- Do not claim free delivery, fast delivery, replacement, plant health guarantee or seller vetting unless verified.
- Hide category tiles that have no products.
- Use real inventory images; show a graceful placeholder if image is missing.
- Hero copy must be short, useful and natural Bangla.

Suggested hero direction (copy subject to editorial approval):
- Eyebrow: “AGRIVA · PLANT MARKET”
- Heading: “ঘরে আনুন একটু সবুজ”
- Supporting line: “আপনার জায়গা ও পছন্দের সঙ্গে মানানসই গাছ খুঁজে নিন।”
- CTA: “গাছ খুঁজুন”

## 4.2 Catalogue / Search

### Purpose
Help shoppers quickly find a plant and compare real product information.

### Desktop
- Page title and search at top.
- Filter sidebar: category, price range and availability only.
- Sort control: recommended, newest, price low-to-high, price high-to-low (preserve only supported existing options).
- Result count and active filter chips.
- Responsive product grid: 4 columns wide desktop, 3 medium.
- Clear empty state and separate load-error state.

### Mobile
- Search visible at top.
- Compact filter and sort controls.
- Selected-filter count and clear action.
- Filter drawer/sheet with clear-all and apply.
- Two-column product grid by default; one column only if card readability requires it.
- Avoid filter drawer covering bottom navigation or device safe area.

### Product card hierarchy
1. Product image (consistent aspect ratio).
2. Product name (Bangla name if actually provided; otherwise stored name).
3. Scientific name only when available and useful, small secondary text.
4. Price and unit.
5. Stock state.
6. Seller verification only if verified and relevant.
7. Wishlist action.
8. View details / Quick Add.

Quick Add is allowed only if current product/cart rules permit it and no unresolved variant is required. Otherwise use “বিস্তারিত দেখুন”. Out-of-stock and inactive products cannot be added.

### Catalogue data constraints
- P0 filters: current text search, category, in-stock-only and supported sorting.
- Do not show rating, light, watering, indoor/outdoor, pet-safe or beginner-friendly filters until those attributes are available in the listing data and data completeness has been verified.
- Wishlist remains browser-local if that is the current implementation; do not imply account sync.
- Search should distinguish no results from network/data failure.

## 4.3 Product Detail

### Purpose
Give enough trustworthy information to make a confident purchase decision.

### Desktop
- Breadcrumb.
- Two-column purchase area: image gallery left; title, scientific name, price, stock, seller verification, quantity and CTA right.
- Description and highlights.
- Structured specifications and care facts, only when present.
- Seller information and verified-buyer reviews.
- Related products if current recommendation query returns valid candidates.

### Mobile
- Image gallery first.
- Product name, optional scientific name, price and stock immediately below.
- Seller verification and wishlist/share actions.
- Description and details in readable sections or tabs.
- Sticky purchase bar only if it does not obscure content, review forms or bottom navigation.

### Detail information hierarchy
- Name.
- Scientific name (optional).
- Price / unit.
- Stock and active availability.
- Seller verification status.
- Quantity.
- Add to Plant Cart / Buy Now.
- Product overview.
- Plant size, pot size, age.
- Sunlight, watering, flowering season.
- Delivery area (only if populated).
- Seller details.
- Reviews and report action.

Do not infer care facts from product title, category or image. Preserve current verified-buyer review eligibility, reporting and moderation.

## 4.4 Plant Market Cart

### Purpose
Make the selected items, quantities and subtotal transparent before checkout.

- Distinct Plant Market cart; never share or merge Marketplace cart lines.
- Product image, name, unit price, quantity control, stock/availability and remove action.
- Clear subtotal.
- Delivery information should say it is confirmed at checkout if that remains the current behavior.
- Checkout CTA is visually prominent and disabled when cart is invalid/unavailable.
- Mobile: stacked line items, compact summary and unobstructed checkout CTA.
- Preserve login gate, server-side stock validation, quantity limits, cart API and current subtotal calculation.
- Provide distinct loading, empty, unavailable and error states.

## 4.5 Checkout

### Purpose
Complete an order with the least possible confusion and without changing existing business rules.

- Bangla-first delivery form with clear labels and required/optional markers.
- Preserve required full name, Bangladesh mobile number, division, district, upazila, union/area and village/road/house fields.
- Preserve optional landmark, postal code and delivery instructions.
- Show order summary and item quantities.
- Show Cash on Delivery only when current `cod_enabled` setting permits it.
- Confirm button clearly states the action.
- Show field-level validation and server errors in Bangla where safe and accurate.
- Disable duplicate submissions while busy; preserve idempotency key and server-side checkout finalization.
- Do not invent delivery fee, ETA or guarantees. Only display delivery calculation details if the current trusted checkout response provides them.
- Success state shows order confirmation and link to Plant Market orders.
- Preserve multi-seller order behavior, stock checks and payment status.

## 4.6 Plant Market Orders

- Preserve existing buyer-scoped Plant Market order history.
- Clear status and payment-status labels in Bangla.
- Show created date, order amount and order items.
- Keep order detail/progress actions within Plant Market routes.
- Do not expose another buyer's order or seller-private data.
- Provide empty, loading and error states.

---

## 5. Shared component system

Build or refine reusable Plant Market components only where they improve consistency and do not fork shared commerce behavior unnecessarily.

- `PlantMarketHeader`
- `PlantMarketMobileNav` (preserve existing behavior)
- `PlantMarketSearch`
- `PlantMarketHero`
- `PlantMarketCategoryCard`
- `PlantMarketProductCard`
- `PlantMarketProductGrid`
- `PlantMarketFilterPanel` / mobile filter sheet
- `PlantMarketPrice`
- `PlantMarketStockStatus`
- `PlantMarketSellerBadge` (verified status only)
- `PlantMarketCareFacts` (render populated fields only)
- `PlantMarketCartSummary`
- `PlantMarketFormField`
- `PlantMarketEmptyState`
- `PlantMarketErrorState`

Use shared design tokens for spacing, colour, border, radius, typography and focus. Do not duplicate the cart, checkout or seller authorization logic in presentation components.

---

## 6. Responsive layout and interaction rules

Target widths:
- Mobile: 360–430px.
- Tablet: 768px.
- Desktop: 1280px and 1440px.

Rules:
- No horizontal overflow at any target width.
- Minimum 44px touch targets for primary interactive controls.
- Keep search and cart easy to reach on mobile.
- Product grid: 2 columns mobile when readable, 3 tablet/medium, 4 wide desktop.
- Use stable image aspect ratios to prevent layout shift.
- Reserve bottom padding for mobile navigation and safe-area insets.
- Sticky purchase bar sits above bottom navigation and must not overlap forms, dialogs or keyboard focus.
- Filter sheet must support close, clear, apply and keyboard/screen-reader operation.
- Buttons must show hover, focus, pressed, disabled and loading states.
- Avoid auto-playing sliders; provide manual controls and accessible labels.

---

## 7. Content and microcopy rules

- Use natural, concise Bangla for primary navigation, actions, form labels and error messages.
- Keep scientific names and product brand names as supplied.
- Use consistent terms for cart, order, stock, seller and delivery across all routes.
- Avoid overclaiming: “যাচাইকৃত বিক্রেতা” only when backend verification confirms it.
- Stock copy must reflect actual stock/status.
- Error messages should explain the next action, not expose database or internal API details.
- Empty catalogue: “এই মুহূর্তে কোনো পণ্য পাওয়া যায়নি” + filter reset.
- Empty cart: “আপনার Plant Market কার্ট এখনো খালি” + “গাছ খুঁজুন”.
- Missing product image: neutral placeholder, never a misleading different plant photo.
- No fabricated review count, rating, scarcity message or countdown.

---

## 8. Accessibility, performance and SEO

### Accessibility
- WCAG 2.2 AA contrast target for text and interactive elements.
- Semantic landmarks and logical heading order.
- Visible keyboard focus and full keyboard operation.
- Explicit form labels, required-state announcements and accessible errors.
- Announce cart updates and async results to assistive technology.
- Meaningful alt text from existing image metadata; decorative images use empty alt.
- Reduced-motion support.
- Do not use colour alone for stock or verification states.

### Performance
- Prioritize only the real hero image.
- Lazy-load below-the-fold product images.
- Use responsive image sizing and stable aspect ratios.
- Avoid shipping unnecessary client JS for static editorial sections.
- Prevent layout shift and avoid oversized mobile hero assets.
- Preserve existing metadata and structured data.

### SEO
- Preserve canonical product slug behavior.
- Preserve Product, Breadcrumb and ItemList structured data where valid.
- Use actual product name, description, price and availability values.
- Do not generate structured claims that are absent from the source product data.
- Keep Marketplace and Plant Market metadata distinct.

---

## 9. Functionality invariants — must not change in this design release

- Marketplace and Plant Market remain separate shopping experiences.
- Shared account and core commerce backend remain shared.
- Plant Market product source, visibility, slug and seller ownership rules remain intact.
- Plant Market cart remains isolated.
- Add-to-cart RPC and server-side stock validation remain intact.
- Quantity validation and maximum quantity remain intact.
- Checkout address validation, COD setting, idempotency and finalization remain intact.
- Multi-seller order creation, payment status and buyer-scoped order history remain intact.
- Seller verification and public profile privacy remain intact.
- Verified-buyer review eligibility, review reporting and admin moderation remain intact.
- Green Exchange, Personal Garden and seller onboarding links keep their current behavior.
- No database, RLS, RPC, payment, order calculation, backend config or production changes without separate approval.

---

## 10. Delivery plan and acceptance criteria

### Phase A — Visual foundation
- Map current CSS to approved semantic tokens.
- Confirm logo lockup and typography.
- Build responsive header/footer and page shell.
- Confirm contrast and focus states.

### Phase B — Discovery
- Home hero and section hierarchy.
- Category cards from real taxonomy.
- Catalogue search, filter and sort controls.
- Product cards and empty/error states.

### Phase C — Purchase journey
- Product detail hierarchy and responsive purchase action.
- Cart summary and quantity states.
- Checkout form and confirmation states.
- Orders presentation.

### Phase D — Regression and review
Test:
- 360px, 390px, 430px, 768px, 1280px and 1440px.
- Logged-out and logged-in states.
- Empty, loading, error and populated catalogue.
- Product with full attributes and product with missing optional attributes.
- In-stock, out-of-stock and inactive product.
- Seller verified and unverified.
- Add/remove/update cart.
- Invalid and valid checkout.
- COD disabled/enabled.
- Duplicate submit protection and successful order.
- Buyer-scoped order history.
- Review eligibility, report and moderation paths.
- Marketplace routes/cart remain unchanged.
- Keyboard, screen reader labels, contrast, image loading and horizontal overflow.

### Acceptance criteria
1. The first mobile screen communicates Plant Market and offers a clear way to search/browse.
2. Product price, availability and primary action are easy to find.
3. All displayed care, seller, review and delivery claims are backed by current data.
4. Every required existing Plant Market commerce flow still works.
5. Marketplace shopping journey is visually and functionally separate.
6. No mobile horizontal overflow or navigation/CTA overlap.
7. Accessibility and performance checks meet the agreed release gates.
8. Product owner reviews Preview before merge; no production action is implied by this document.

---

## 11. Decisions locked by this specification

| Decision | Selected direction |
|---|---|
| Visual style | Premium Botanical |
| Language | Bangla-first, English for useful supporting terms |
| Header | Compact AGRIVA logo + Plant Market descriptor |
| Tagline | Footer/editorial usage; not required in compact header |
| Palette | Existing AGRIVA tokens + restrained warm cream / sage botanical surfaces |
| Homepage | Editorial hero, real categories, verified product collections |
| Catalogue | Preserve current catalogue anchor for first release |
| Product card | Image, name, price, stock, verified seller where applicable, action |
| Product detail | Clear buying panel + populated plant facts + verified reviews |
| Cart / checkout | Improve clarity, preserve current APIs and business rules |
| Marketplace | Separate storefront and shopping journey |
| New backend features | Out of scope for this visual redesign |

## 12. Owner review gate

This specification resolves the visual and language direction. Before implementation, review the final page hierarchy, Bangla microcopy and token mapping. Any proposed feature requiring new product attributes, new policy promises, new payment/delivery rules, schema or API work must be separately scoped and approved.



---

## 13. Recommended experience enhancements — incorporated

The following recommendations strengthen Plant Market as a premium botanical shopping and discovery experience while keeping the first release focused on existing product data and commerce capabilities.

### 13.1 Lifestyle-based plant discovery

Where current catalogue data supports it, organize discovery around customer intent as well as product category. Potential groupings include ঘরের জন্য গাছ, বারান্দার জন্য গাছ, ফুলের গাছ and কম যত্নে বাঁচে এমন গাছ.

**Data gate:** groupings must be backed by reliable product attributes or an explicitly curated, owner-managed collection. Do not infer suitability from a product name or image. If the data is unavailable, retain category-based discovery until it is ready.

### 13.2 Premium product-card refinement

Prioritize large consistent photography, product name and optional scientific name, clearly presented price/unit, accurate stock state, verified seller status where supported, restrained wishlist control and one clear primary action. Quick Add is allowed only under current cart rules; otherwise show product details. Avoid crowded metadata, fake urgency, unsupported ratings and decorative badges.

### 13.3 Useful plant-care information

Show sunlight, watering, plant size, pot size, age, flowering season and other verified highlights only when the corresponding stored fields are populated. Use simple Bangla labels and text alongside visual cues. Do not generate care advice from images, titles or broad categories. Omit missing attributes rather than guessing.

### 13.4 Trust-focused cart and checkout

Show product, quantity, unit price and subtotal clearly. Show delivery fee and final total only when supplied by the trusted checkout calculation. If delivery is calculated later, explain that before order confirmation. Keep address fields, COD availability, stock validation, idempotency and order finalization unchanged. Do not imply free delivery, guaranteed delivery time, replacement or return terms unless approved policy and current system behavior support the claim.

### 13.5 Curated collections

Use editorial collections only when their source is reliable: নতুন এসেছে requires reliable created_at ordering; নির্বাচিত গাছ requires a real owner-curated collection; ফুলের গাছ or Indoor Collection requires accurate attributes or curated membership. Do not use বেস্ট সেলার, জনপ্রিয় or ট্রেন্ডিং without evidence from an approved sales or ranking source. Hide empty collections.

### 13.6 Wishlist and recently viewed

Retain the existing browser-local wishlist behavior and do not imply account sync. Provide clear add/remove states and accessible labels. A lightweight recently viewed section may be considered only if it uses locally available browsing state without new backend requirements, privacy surprises or material performance cost. Both remain secondary to discovery and purchase actions.

### 13.7 Editorial Plant Journal

A Plant Journal can build trust through useful Bangla content about plant care, plant selection and home greenery. Link only to an existing, maintained content destination. If no content system or approved articles exist, do not create dead links or placeholder articles. A full journal/CMS and publishing workflow are future scope requiring separate approval.

### 13.8 Premium mobile experience

Mobile must be intentionally designed rather than merely compressed desktop: keep search and cart easy to reach, use readable two-column cards, compact accessible filter/sort controls, unobstructed sticky purchase actions, clear checkout summary and reachable primary action. Respect safe-area insets, reduced motion, touch targets and accessibility requirements in Sections 6 and 8.

### 13.9 Priority and release boundary

| Priority | Experience | Release treatment |
|---|---|---|
| P0 | Premium homepage, product cards, search/catalogue, product detail, Plant Market cart, checkout, responsive navigation | Required for visual redesign release |
| P1 | Lifestyle discovery, populated care facts, verified curated collections, wishlist refinement, recently viewed | Include only where existing data and architecture support them without backend changes |
| P2 | Plant Journal/CMS, advanced Plant Finder, My Garden and personalized plant tools | Future scope; separate product and technical approval required |

**Release principle:** deliver the strongest experience using current verified data and existing APIs first. New schema, RPC, RLS policy, account-synced wishlist, editorial CMS, recommendation engine, delivery/payment rule or production configuration is outside this implementation scope and requires separate approval.

---

## 14. Updated owner review gate

Review this complete specification, including the enhancements and their data/release gates, before implementation. The selected direction remains Premium Botanical + Bangla-first. P0 defines the visual redesign; P1 is conditional on existing data and architecture; P2 is future scope.

Implementation remains limited to the approved PR branch and Preview environment. Product owner review of Preview is required before merge. No merge, production deployment, production migration or production configuration change is authorized by this document.

**This document is a design and implementation specification only; updating it does not change application code or production systems.**


---

## 15. User-provided mobile visual reference — design translation

The owner-provided three-screen botanical shopping reference is the primary visual reference for the mobile experience. Use it as inspiration for layout, hierarchy and interaction patterns, not as a pixel-perfect copy. AGRIVA's own logo, brand tokens, Bengali-first content and actual product data remain authoritative.

### 15.1 Shared visual language

- Use a quiet warm-cream canvas with soft sage/green supporting surfaces and AGRIVA green for primary actions and active states.
- Keep typography clean and restrained, with strong readability in Bengali.
- Use generous rounded image cards and product surfaces, subtle borders/shadows and calm spacing. Avoid excessive pills, badges or ornamental elements.
- Prioritize high-quality, real Plant Market product photography with consistent crops. Never use a generic plant image as if it were the item for sale.
- Keep the visual focus on the plant; controls and metadata should remain secondary.
- The reference's dark pill-shaped primary action may inform CTA shape, but its colour must be adapted to AGRIVA's accessible green palette rather than copied as black.

### 15.2 Mobile catalogue screen

- Compact top identity row with AGRIVA logo/Plant Market descriptor and search action.
- A short Bangla discovery headline and horizontally scrollable filter/category chips.
- A prominent curated/product feature card with real product imagery, price, optional verified label and wishlist action.
- A readable two-column catalogue grid below the feature area.
- Persistent bottom navigation using existing Plant Market destinations and behavior.
- Filter chips and featured labels must reflect real filters/curation; do not invent “Fresh Picks”, “Plant of the Month” or other editorial claims without an approved source.

### 15.3 Mobile product-detail screen

- Large product photograph is the dominant first element, with a clear back/navigation affordance.
- Present the product name, optional scientific name, price and stock status immediately below the image.
- Show care facts (such as sunlight, watering or growth stage) only when the corresponding product data exists and is reliable. Use concise Bangla labels; keep scientific terms secondary.
- Place wishlist separately from the main purchase action.
- Use a prominent bottom purchase CTA where appropriate, respecting safe areas and not covering content or bottom navigation.
- Do not display inferred “Easy Care”, “Pet-Friendly”, “Air Purifier”, moisture level, light absorption or growth-stage badges unless AGRIVA has verified product-specific data for those exact claims.

### 15.4 Mobile cart screen

- Use compact product rows with thumbnail, product name, available variant/size only when supported, unit price and accessible plus/minus quantity controls.
- Show subtotal and any trusted delivery amount in a distinct warm-neutral summary surface.
- Show the calculated total from the existing trusted checkout/cart logic; never hardcode free delivery or sample prices.
- Use a prominent full-width checkout action, with adequate bottom safe-area spacing.
- Preserve existing Plant Market cart isolation, stock validation, login gate and checkout APIs.

### 15.5 Desktop translation

- Retain the same colour, typography, card, image and control language.
- Expand the catalogue into an editorial desktop composition: wider hero, clear content columns, optional filter sidebar and a spacious product grid.
- Product detail should use a balanced gallery-and-purchase-panel layout.
- Cart and checkout should use a readable main-content plus order-summary layout without changing any commerce behavior.
- Desktop should feel like the same botanical boutique, not a separate design system.

### 15.6 Reference-to-AGRIVA constraints

- Replace the reference brand name and any third-party visual identity with AGRIVA branding.
- All customer-facing interface labels and actions are Bangla-first; product scientific names remain in English/Latin as supplied.
- Adapt the reference's pale green palette to AGRIVA's existing green/gold tokens and supporting cream/sage surfaces.
- The reference's sample products, prices, counts, labels and delivery promises are illustrative only and must never be copied as live content.
- Keep Marketplace separate and retain shared account/core commerce services.
- No database, API, payment, order, delivery-policy or production changes are implied by this visual reference.



---

## 16. Owner's expanded visual reference and final interaction requirements

The owner supplied three additional mobile references: a compact cart screen, a premium botanical product overview, and a plant discovery/product-detail app. These supersede earlier generic marketplace-style visual cues for the Plant Market mobile experience.

### 16.1 Plant Market catalogue / discovery

- The catalogue entry point must feel like a botanical shopping app, with AGRIVA identity, Bengali discovery copy, search, clear category access and an explicit **ফিল্টার** control beside **সাজান**.
- Supported filters remain limited to verified data and existing behavior: category, in-stock-only and browser-saved products. Do not add unsupported pet-safe, indoor/outdoor, sunlight, difficulty, ratings or delivery filters.
- The sort control must expose only the currently supported ordering: relevance/recommended, newest, price low-to-high and price high-to-low; all labels in Bengali.
- Product cards should prioritize a real plant image, Bengali product name, optional scientific name in Latin script, current price/unit, stock state and wishlist. Do not invent ratings, reviews, promotional discounts or product attributes.
- Maintain a refined, spacious two-column mobile grid and an editorial, wider desktop catalogue using the same AGRIVA design tokens.

### 16.2 Single-product experience

- Large, high-quality plant image/gallery first, with calm botanical background and concise product summary.
- Bengali UI for category, stock, price, quantity, care details, seller information, reviews, navigation and feedback messages. Product scientific names remain in English/Latin exactly as supplied.
- Both **কার্টে যোগ করুন** and **এখনই কিনুন** must be available in the main purchase area.
- On mobile, a persistent sticky purchase bar must show the current price and both actions. The sticky actions must use the same selected quantity and same validated add-to-cart/checkout flow as the main purchase controls.
- Respect stock limits, authentication/login continuation, existing Plant Market cart isolation and checkout semantics. Do not bypass the existing cart API.
- Do not introduce payment methods or payment promises that are not enabled in AGRIVA.

### 16.3 Cart and checkout

- Cart rows use real product thumbnails, Bengali product names, unit prices, quantity controls, line totals and remove actions.
- Keep the selected-item/cart total logic grounded in existing backend data; delivery charges and final payable amount remain server-calculated and are not hardcoded.
- Use Bengali for all visible labels, actions, validation, empty states, loading and error messages. Scientific product names are the only intended English-language product field.
- Checkout retains existing Bangladesh address inputs, COD enablement guard, idempotency and order creation behavior. Translate “Cash on Delivery” in the UI to **পণ্য হাতে পেয়ে মূল্য পরিশোধ** without changing the underlying payment method or backend values.

### 16.4 Branding and localization

- AGRIVA logo and official green/gold tokens remain authoritative. Reference brands, names, prices, ratings, payment logos and sample product content must not be copied.
- Keep warm cream and muted sage as supporting surfaces only; primary actions and selected states use AGRIVA green.
- Bengali-first applies to all Plant Market customer-facing UI, including header, navigation, filter/sort, product details, cart, checkout, empty/error/success states and footer. Keep proper nouns such as AGRIVA, and scientific names, where necessary.
- This visual refinement does not authorize schema, API, RPC, RLS, payment, delivery-policy or production changes.
