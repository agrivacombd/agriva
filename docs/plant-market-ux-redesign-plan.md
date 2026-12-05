# Plant Market UX & Redesign Plan

**Status:** Plan for product-owner review; implementation must follow this plan.
**Reference:** https://charulata.green/
**AGRIVA direction:** Premium Botanical Storefront, using the existing AGRIVA Brand Kit.
**Scope:** Plant Market experience only. Marketplace and shared commerce services are not redesign targets.

## 1. Product experience principles

1. **Botanical-first, not generic marketplace:** photography, plant discovery, care confidence and editorial storytelling lead the experience.
2. **Premium but practical:** generous whitespace and refined typography must not hide price, stock, delivery, variants or the add-to-cart action.
3. **Bangladesh-ready:** Bangla-first content where appropriate, BDT prices, mobile-first layouts, clear delivery information and existing local checkout options.
4. **Trust before persuasion:** show only verified seller, plant health, replacement, delivery and care promises that AGRIVA can actually fulfil. Do not copy Charulata's guarantees as AGRIVA claims.
5. **One coherent journey:** discovery → product detail → cart → checkout → order tracking, with clear back-navigation and preserved cart state.
6. **Preserve platform architecture:** Plant Market and Marketplace remain separate storefront journeys; authentication, account and core commerce backend remain shared wherever they are shared today.

## 2. Reference analysis: what to learn from Charulata

Charulata's current storefront combines:
- A clear nursery proposition and strong hero with a primary browse action.
- A best-selling / popular-products entry point.
- A compact trust-and-delivery reassurance strip.
- Visual category discovery.
- New arrivals and category-specific product collections.
- A full catalogue with category, price, stock and rating filters.
- Product states such as discount, out of stock and made-to-order.
- Supporting content for gifting, planting initiatives and after-purchase support.
- Mobile-oriented navigation for Home, Categories, Chat, Cart and Account.

AGRIVA should adopt the useful information architecture and shopping patterns, not copy Charulata's exact assets, copy, visual identity, guarantees or implementation.

## 3. Proposed information architecture

### Plant Market home
1. **Storefront header:** AGRIVA identity, Plant Market label, search, account and cart. Keep Marketplace navigation available but visually secondary.
2. **Editorial hero:** botanical image/art direction, concise value proposition, primary “Explore plants” action and secondary discovery route. Avoid oversized copy that pushes products far below the fold.
3. **Trust strip:** only confirmed AGRIVA service facts (e.g. delivery coverage, seller verification, support or return policy); hide claims that are not operationally guaranteed.
4. **Shop by category:** image-led, understandable categories derived from actual product taxonomy.
5. **Popular / best picks:** curated or data-backed; never label arbitrary products “best sellers” without sales evidence.
6. **New arrivals:** only when reliable created/published timestamps exist.
7. **Editorial collections:** e.g. Indoor plants, flowering plants, fruit plants, balcony/roof garden, easy-care plants—only where product attributes support them.
8. **All plants / catalogue preview:** visible product count, useful sorting, filters and “view all”.
9. **Plant care / community modules:** Personal Garden, Green Exchange and seller onboarding as secondary destinations, not competing primary shopping CTAs.
10. **Footer:** support, delivery/returns, policies, seller information and contact links already supported by AGRIVA.

### Catalogue / search results
- Search by common name and available botanical name.
- Filters: category, price range, availability and any genuinely stored attributes (light, water, indoor/outdoor, size, seller). Do not fabricate filters from unstructured descriptions.
- Sort: relevant/default, newest only with valid timestamps, price low/high; popularity only if backed by data.
- Mobile filters open in a usable sheet/drawer with selected-filter count, clear-all and apply actions.
- Keep filter state in URL/query parameters where compatible, so refresh/back/share retains the result.
- Product cards show image, name, price/price range, stock state, seller/verification context where applicable, and a clear add/view action.

### Product detail
- Large image gallery with consistent image ratios and useful alt text.
- Name, price/variant price, stock and seller identity near the top.
- Variant/size selection before add-to-cart where required.
- Clear delivery estimate/coverage only where available; otherwise show a transparent delivery-information link.
- Plant information in scannable sections: overview, size/condition, care instructions, seller details, delivery/returns and reviews when available.
- Verified-buyer reviews and reporting/moderation flows remain intact.
- Sticky mobile purchase bar must respect stock, variant selection and existing cart rules.

### Cart, checkout and order lifecycle
- Preserve existing Plant Market cart, validated quantity, checkout, COD/payment status, order creation, buyer/seller scoping and order timeline.
- Make totals, delivery charges (if known), payment method and shipping address clear before confirmation.
- Do not introduce new payment methods, discounts, promises or shipping calculations as part of a visual redesign.
- Provide useful empty-cart, loading, unavailable-product, validation and error states.
- Retain existing order details and tracking access.

## 4. Visual design direction

### Brand system
- First inspect and reuse the actual AGRIVA Brand Kit: logo, approved palette, typography, spacing scale, radii, shadows, icon style and button rules.
- Do not invent a new AGRIVA logo, replace brand colours with a generic botanical palette, or hard-code one-off colours where tokens exist.
- Use botanical photography and calm editorial composition as the *layout/art-direction layer*; AGRIVA brand tokens remain authoritative.
- Define semantic tokens for storefront background/surface, text, muted text, primary action, borders, status and focus states, mapped to existing brand tokens.

### Component language
- Editorial serif/display treatment only where allowed by the Brand Kit; highly readable body typography.
- Consistent product image aspect ratios and object-fit rules; no stretched or mismatched thumbnails.
- Restrained borders, soft elevation and rounded corners consistent with existing AGRIVA components.
- Clear visual hierarchy: product name and price must remain more prominent than decorative labels.
- Accessible contrast, visible keyboard focus, touch targets around 44px minimum and reduced-motion support.

## 5. Mobile-first interaction requirements

- At 360–430px widths, the first screen should communicate what Plant Market sells and provide an obvious browse/search path.
- Search and cart remain easy to reach; mobile bottom navigation must not cover content or checkout controls.
- Catalogue uses a compact two-column card grid where content remains readable; adapt to one column at narrow widths if necessary.
- Filter and sort controls must be thumb-friendly and preserve state.
- Add-to-cart gives immediate, accessible feedback without unexpectedly navigating away.
- Sticky elements must account for safe areas and not overlap product cards, modals or form actions.
- No horizontal overflow at common mobile widths.

## 6. Functionality and data invariants (must not regress)

- Product source, eligibility/visibility and seller ownership rules.
- Existing product routes, slugs and deep links.
- MarketplaceCore/cart integration and Plant Market cart isolation/behavior as currently implemented.
- Validated cart quantities and stock checks.
- Checkout validation, idempotency, payment method/status handling and order creation.
- Buyer/seller order scoping and order timeline.
- Seller verification disclosure and public seller profile privacy boundaries.
- Verified-buyer review submission, review reporting, admin moderation and audit trail.
- Personal Garden, Green Exchange and Plant Seller entry points.
- Authentication/account and shared core commerce backend.
- Existing SEO metadata and structured data; update only when verified and consistent with page content.

No schema, RLS, RPC, payment, order or production configuration changes are part of this visual redesign unless separately proposed and explicitly approved.

## 7. Implementation phases

**Phase 0 — Audit (before design implementation)**
- Inspect the current Plant Market routes/components, data model, Brand Kit and responsive behavior.
- Map every existing action and state to the new page architecture.
- Record actual available product fields and verified service promises.
- Identify reusable components and any functionality currently coupled to MarketplaceCore.

**Phase 1 — Design specification**
- Create desktop and mobile wireframes for Home, Catalogue, Product Detail, Cart and Checkout.
- Define component states: loading, empty, error, unavailable, out-of-stock, variant-required and success.
- Map visual decisions to AGRIVA Brand Kit tokens.
- Review the design against the reference and approve before implementation.

**Phase 2 — Storefront shell and Home**
- Build header, hero, trust strip, category discovery, product collections and footer.
- Use live product data; do not add fake product content or fake popularity labels.

**Phase 3 — Catalogue and product detail**
- Implement responsive discovery, filters, sorting, cards, image gallery and product information hierarchy.
- Preserve route behavior and product actions.

**Phase 4 — Cart, checkout and account/order touchpoints**
- Apply visual improvements without changing business rules or backend behavior.
- Verify all existing Plant Market purchase and order paths.

**Phase 5 — QA and release readiness**
- Desktop: 1440px and 1280px.
- Tablet: 768px.
- Mobile: 390px and 360px.
- Keyboard navigation, focus, contrast, screen-reader labels and reduced motion.
- Test category/search/filter/sort/product/variant/add-to-cart/quantity/checkout/order flows.
- Verify no cross-contamination with Marketplace journeys.
- Run existing CI, release gate, moderation integration and Preview browser smoke tests.
- Human product-owner review of Preview before any merge/release.

## 8. Acceptance criteria

- Plant Market visibly reads as a premium botanical store, not a generic marketplace page.
- AGRIVA Brand Kit is used consistently; no unapproved colour/type/logo system.
- A user can discover a plant, understand price/availability/seller context, add it to cart and complete the existing checkout without loss of functionality.
- Catalogue search, filters and sorting are understandable and usable on mobile.
- Product, cart, checkout and order states have clear loading/empty/error/success feedback.
- No broken routes, console/runtime errors, horizontal overflow or inaccessible controls in tested viewports.
- Marketplace storefront remains visually and functionally unchanged.
- No backend or production changes are introduced by the redesign.

## 9. Explicit non-goals

- Rebuilding the Marketplace as part of this task.
- Replacing authentication or shared commerce backend.
- Reworking database schema, RLS, RPCs, payment integration or order business logic.
- Copying Charulata's brand assets, exact text or unverified commercial guarantees.
- Adding unsupported product attributes, fabricated reviews, popularity rankings or delivery promises.
- Merging the PR or deploying to Production without explicit release approval.

## 10. Review gate

This document is the proposed plan. The previous initial visual pass is not considered the completed redesign. Implementation should proceed phase by phase against this plan, with functional regression checks after each phase.


## 11. Recommended enhancements for a best-in-class experience

These enhancements are proposed additions. They are not assumed to exist in the current backend and must be audited before committing to implementation.

### A. Need-based plant discovery
- Organize discovery around real customer needs: low-light spaces, beginner-friendly plants, balcony/roof gardens, flowering plants, fruit plants and gifting.
- Use only attributes actually available and reliable in product data.
- Where attributes are missing, do not infer them from product names or arbitrary descriptions.

### B. Plant Finder (future differentiator)
- Offer a short optional guided quiz: indoor/outdoor, light availability, care time and preferred plant type.
- Recommend only products with matching, verified attributes.
- Explain why each result fits; allow users to browse all products without completing the quiz.
- Treat this as a later phase after product attributes and data quality are audited.

### C. Richer product cards
- Consistent, high-quality product imagery, readable name and price, availability, category/type and seller verification where applicable.
- Quick add only for products that need no unresolved variant/option selection.
- Preserve stock validation and show immediate accessible add-to-cart feedback.

### D. Product care profile
- Product details should surface verified plant size/condition, light and watering needs, indoor/outdoor suitability, care difficulty and seller information where these fields exist.
- Clearly distinguish missing information from a negative property; never fabricate care instructions.
- Keep delivery, return and replacement information linked to actual AGRIVA policy.

### E. Delivery transparency and trust
- Show serviceable location, delivery charge and estimate only when supported by existing operational data.
- Explain the applicable damaged-on-arrival/return policy only if an approved policy exists.
- Do not promise nationwide delivery, fixed delivery times or plant replacement unless verified.

### F. Wishlist and comparison (future scope)
- Audit whether saved products already exist in the account model before proposing new persistence.
- Consider comparing a small number of plants by verified price, size, light, watering and care attributes.
- Keep these enhancements out of the first visual redesign release if they require schema/API changes.

### G. Post-purchase plant care
- Connect purchased plants to Personal Garden where current capabilities permit.
- Offer care reminders, guides and a growth journal as a later experience.
- Avoid duplicating Personal Garden functionality or adding reminders without a clear opt-in and reliable care data.

### H. Performance and inclusive design
- Optimize and lazy-load product imagery; prioritize the hero image and first visible products.
- Use responsive image sizes, avoid layout shifts and keep mobile payloads lean.
- Support keyboard navigation, screen readers, visible focus, adequate contrast, reduced motion and readable Bangla/English typography.
- Maintain usable behavior on low-bandwidth mobile connections.

## 12. Prioritization

**P0 — Must be included in first redesign**
- Brand Kit audit and token mapping.
- Home, category discovery, catalogue, product details and mobile navigation.
- Search/filter/sort using supported data.
- Clear price, stock, seller and delivery information where available.
- Existing cart, checkout, orders and account journeys preserved.
- Accessibility, performance and responsive QA.

**P1 — Include only if existing data/components support it**
- Need-based collections and filters.
- Product care profile.
- Curated collections backed by real product data.
- Quick add with variant and stock safeguards.
- Purchase-to-Personal-Garden handoff if already supported.

**P2 — Separate product enhancements requiring discovery/design approval**
- Plant Finder quiz and structured plant attributes.
- Wishlist persistence.
- Product comparison.
- Care reminders and growth journal enhancements.
- New delivery promise, return/replacement workflows or backend changes.

## 13. Product success measures

Instrument or review existing analytics where available; do not add invasive tracking by default.
- Product-list-to-product-detail click-through.
- Search usage and zero-result rate.
- Filter use and product discovery completion.
- Add-to-cart rate and checkout completion.
- Checkout validation failures and cart abandonment.
- Mobile page performance and layout stability.
- Support contacts related to product mismatch, delivery expectations or plant care.
Compare before/after only when reliable baseline data exists.

## 14. Design review gate before implementation

Before coding, prepare and review:
1. Current Brand Kit inventory and token mapping.
2. Desktop and mobile wireframes for Home, Catalogue, Product Detail, Cart and Checkout.
3. Product-data capability matrix: available fields vs proposed UI claims.
4. Interaction/state map for loading, empty, error, out-of-stock, variant-required and success.
5. P0/P1/P2 scope confirmation and regression checklist.

Only after this design review should implementation begin.

## 15. Audit and wireframe deliverable

The Phase 0 audit and Phase 1 first-pass responsive wireframes are documented in [`docs/plant-market-brand-data-audit-wireframes.md`](./plant-market-brand-data-audit-wireframes.md). This companion document records verified repository brand assets/tokens, current product/cart/checkout/order data fields, data limitations, five desktop/mobile screen wireframes, preserved functionality and owner approval questions. It is a low-fidelity structural specification; final visual design and implementation remain gated on product-owner review.
