# Plant Market — Brand Audit, Product Data Audit & Responsive Wireframes

**Status:** Audit and proposed design specification for product-owner review  
**Branch:** `feat/marketplace-plant-market-mobile-ux`  
**Scope:** Plant Market only. No app code, schema, API, Marketplace, or production changes are included.  
**Reference direction:** Charulata-style premium botanical retail, expressed through AGRIVA's existing identity.

---

## 1. Executive findings

1. The repository contains an AGRIVA SVG wordmark and implementation-level brand tokens, but the inspected repository documentation does not expose a single authoritative Brand Book / Brand Kit guide. Treat the CSS tokens and logo as the current source of truth until the owner supplies or confirms a formal guide.
2. The current Plant Market homepage reads product data from `plant_market_products` through `get_ranked_plant_market_products`, with a fallback projection. The catalogue is rendered through the shared `MarketplaceCore` component.
3. The product detail route has richer botanical attributes than the homepage product type exposes. This is an opportunity: show only fields actually returned for a product, and avoid presenting empty or inferred care claims.
4. Plant Market has distinct cart, checkout and order routes, APIs, mobile navigation and cart data. Checkout is currently Cash on Delivery and validates a required Bangladesh delivery address.
5. The catalogue currently lives as an anchor section on `/plant-market#plant-catalogue`; no separate catalogue/search route was found in the inspected route paths. This wireframe preserves that route and treats it as a catalogue state, not a new route commitment.
6. The proposed wireframes are information architecture and layout proposals, not final pixel-perfect comps. They need product-owner approval before implementation.

## 2. Brand Kit audit

### 2.1 Verified assets and tokens in the repository

| Area | Repository evidence | Audit result |
|---|---|---|
| Primary wordmark | `public/branding/agriva-agriculture-brand-logo.svg` | Available; SVG includes AGRIVA wordmark and “Growing a Better Tomorrow” tagline |
| Logo colours | SVG gradients: `#32a83d → #004b32`; gold gradient `#f5a900 → #ffd34e`; wordmark `#004b32` | Brand artwork colours are verified from the SVG |
| Primary CSS green | `--agriva-green: #0b6b4f` | Defined in `app/globals.css` |
| Dark green | `--agriva-green-dark: #064b39` | Defined in `app/globals.css` |
| Gold accent | `--agriva-gold: #c99a3e` | Defined in `app/globals.css`; not currently a consistent Plant Market accent |
| Cream background | `--agriva-cream: #f6f8f3` | Defined in `app/globals.css` |
| Shared semantic tokens | `--agriva-ink: #173629`, `--agriva-muted: #5b6d63`, `--agriva-border: #e1e9e2`, `--agriva-surface: #fff`, `--agriva-page: #f6f8f5`, focus rgba token | Defined in `app/globals.css` |
| Body typography | `Noto Sans Bengali`, `Hind Siliguri`, then system fallbacks | Declared as CSS font stack; no explicit font asset/import was identified in inspected layout |
| Display typography | Plant Market uses Tailwind `font-serif` in its hero/editorial headings | Implementation choice, not verified as an official brand typeface |
| UI framework | Tailwind CSS; shared global focus, input, surface and responsive rules | Verified from `tailwind.config.js` and `app/globals.css` |
| Icon style | Lucide React icons used in Plant Market | Verified in inspected Plant Market components |

### 2.2 Current Plant Market styling versus AGRIVA base tokens

The current Plant Market implementation also uses a local editorial palette in `app/globals.css` and route JSX:

- Deep botanical green: `#315d43`
- Plant ink: `#263b2e`
- Warm background: `#f7f5ed` / `#f7f6ef`
- Warm surface: `#fffefa`
- Sage accent: `#71865c` and `#527451`
- Warm border: `#e7e2d5` / `#d9ddce`

These values create the intended botanical mood, but are hard-coded and not mapped to a documented token set. They should be rationalized into semantic tokens and checked against AGRIVA's primary identity, rather than replaced wholesale by a new unrelated palette.

### 2.3 Brand decisions recommended for the wireframes

| Semantic role | Recommended source | Proposed use |
|---|---|---|
| Brand primary / primary CTA | AGRIVA green token `#0b6b4f` | Primary buttons, active navigation, key links |
| Brand deep | AGRIVA dark green `#064b39` / SVG deep green `#004b32` | Wordmark, strong headings where appropriate |
| Brand accent | AGRIVA gold `#c99a3e` | Small highlight only; not large backgrounds |
| Botanical soft surface | Current Plant Market warm cream/sage, tokenized after approval | Editorial section backgrounds and product image wells |
| Main text | Shared `--agriva-ink` | Body and product information |
| Muted text | Shared `--agriva-muted` | Secondary labels and supporting content |
| Border | Shared `--agriva-border`, with warm variant only where justified | Cards, fields, separators |
| Focus | Existing `--agriva-focus` | Keyboard focus ring |

### 2.4 Brand audit gaps / approval points

- No authoritative brand guideline file was located in the inspected documentation paths. Confirm whether a separate Brand Kit PDF/Figma file exists outside this repository.
- Confirm approved display font. Until then, keep the existing body font stack and use the serif display treatment sparingly as a layout treatment, not a claimed official font.
- Confirm logo lockup rules, minimum size, clear space and whether the tagline is mandatory in storefront header.
- Check actual contrast ratios for the selected foreground/background combinations before coding.
- Keep the AGRIVA logo; do not create a new Plant Market logo. A small “Plant Market” descriptor can sit beside or below the AGRIVA wordmark.

**Brand audit verdict:** sufficient evidence exists to create a provisional token-mapped wireframe. It is not sufficient to claim a fully verified formal Brand Kit. Owner confirmation is required for the unresolved items above.

---

## 3. Product Data Audit

### 3.1 Homepage / catalogue data currently available

The homepage calls `get_ranked_plant_market_products({ p_limit: 500 })`. If that RPC errors, it falls back to:

`id, name, slug, category, description, price, stock, unit, image_url, created_at`

The shared `MarketplaceProduct` type also permits `category_slug` and `subcategory_slug`, but the inspected fallback projection does not select those fields.

| Field | Homepage fallback projection | Intended UI use | Confidence / limitation |
|---|---:|---|---|
| `id` | Yes | Product identity, add-to-cart | Available |
| `name` | Yes | Product title | Available |
| `slug` | Yes | Product detail URL | Available; canonicalized |
| `category` | Yes | Category label / category chips | Available; free-text taxonomy may be inconsistent |
| `description` | Yes | Search matching / possible excerpt | Available; not a structured plant-care field |
| `price` | Yes | BDT price | Available; null/invalid values need safe UI state |
| `stock` | Yes | In-stock / sold-out state | Available; numeric stock is authoritative for availability |
| `unit` | Yes | Price unit label | Available; fallback defaults to piece |
| `image_url` | Yes | Product / hero imagery | Nullable; image fallback required |
| `created_at` | Yes | Newest sort / date-based collections | Available in fallback projection |
| `category_slug`, `subcategory_slug` | Not in fallback projection | Taxonomy filtering | Only usable when returned by RPC or another verified query |

### 3.2 Product detail fields selected by the current route

The detail route selects:

- Identity and seller: `id`, `seller_id`, `name`, `slug`
- Classification: `scientific_name`, `category`, `category_slug`
- Plant/size facts: `plant_size`, `pot_size`, `plant_age`
- Care / seasonal facts: `sunlight`, `watering`, `flowering_season`
- Delivery field: `delivery_area`
- Content and price: `description`, `price`, `stock`, `unit`
- Media: `image_url`, `image_urls`, `image_alt`
- Search / merchandising metadata: `seo_title`, `seo_description`, `focus_keyword`, `seo_keywords`, `brand`, `origin`, `highlights`, `usage_instructions`

The page also calls `get_public_plant_seller_verified` for seller verification and reads approved product reviews. These should remain visible only under the existing authorization and moderation rules.

**Important:** A field being selected does not prove it is populated for every product. The UI should omit absent attributes or show a neutral “তথ্য দেওয়া হয়নি” state only if the product-owner wants that explicit disclosure. Do not infer sunlight, watering, pet safety, indoor suitability or care difficulty from product names.

### 3.3 Cart data and actions

Current Plant Market cart reads:

- Cart line: `id`, `product_id`, `quantity`
- Related product: `name`, `slug`, `price`, `stock`, `unit`, `image_url`, `status`, `seller_id`

Existing actions:
- Add item through `plant_market_add_to_cart` RPC.
- Change quantity with stock and max-100 validation.
- Remove cart line.
- Show subtotal.
- Block checkout when a product is inactive, unavailable or quantity exceeds stock.
- Login is required to view/use the account cart.

### 3.4 Checkout and order data

Current checkout:
- Required address fields: full name, Bangladesh mobile number, division, district, upazila, union/area, village/road/house.
- Optional: landmark, postal code, delivery instructions.
- Cash on Delivery is conditional on the live `cod_enabled` site setting.
- A client-generated idempotency key is sent to `plant_market_finalize_checkout`.
- Server response includes checkout ID, order IDs, total and replay status.
- The order history reads order ID, seller ID, total amount, status, payment status, created time and order item name/quantity/unit price/line total.

### 3.5 Data gaps that affect design scope

| Proposed UI / feature | Data status | Recommendation |
|---|---|---|
| Search by name/category/description | Existing catalogue client supports text search | P0; preserve and make prominent |
| Category filter | Existing category filter; current homepage derives up to six distinct category strings | P0; use actual returned categories |
| Sort: recommended/newest/price low/high | Existing client sort options | P0; preserve |
| In-stock-only | Existing client state | P0; expose clearly |
| Wishlist | Existing localStorage-based Plant Market key | P1; keep clear that it is browser-local, not cross-device account sync |
| Rating filter / average rating on catalogue cards | Not in homepage projection; reviews exist on detail page | Do not promise until aggregate query is audited |
| Light / watering filters | Detail fields exist; not included in homepage fallback projection/type | P1 only after listing query and data completeness audit |
| Indoor/outdoor, pet-friendly, beginner-friendly | Not established by inspected fields | P2; needs structured verified attributes |
| Plant Finder quiz | Not enough reliable structured attributes confirmed | P2 |
| Delivery estimate / delivery charge breakdown | Checkout API validates address and finalizes total; inspected client shows subtotal before submit and final total after success | P0 design gap: confirm whether delivery charge/estimate can be surfaced from existing RPC without business-rule changes |
| Replacement / live-arrival guarantee | No verified AGRIVA policy found in inspected flow | Do not display a promise |
| Compare plants | No current comparison flow identified | P2 |
| Personal Garden purchase handoff | Not confirmed in inspected routes/components | Separate audit before proposing integration |

### 3.6 Data integrity rules for design

- Never add fabricated bestseller labels, ratings, reviews, care facts or delivery promises.
- Show sold-out state based on stock and active status; do not rely on a badge alone to enforce add-to-cart.
- Preserve seller verification and verified-buyer review constraints.
- Product card Quick Add must be disabled when stock is zero, price is unusable, or a required variant cannot be selected safely.
- Do not expose private seller data or buyer/order data.
- Preserve separate Plant Market cart and order journeys; do not route users into Marketplace cart.

---

## 4. Proposed information architecture and navigation

### Desktop header
- AGRIVA logo + “Plant Market” descriptor.
- Main navigation: Shop / Categories / Green Exchange (secondary).
- Search field in the header.
- Account and Plant Cart actions on the right.
- Marketplace is an intentional secondary cross-link, not mixed into Plant Market categories.

### Mobile navigation
Preserve the current five-item bottom navigation concept:
- Home
- গাছ খুঁজুন
- বিনিময়
- কার্ট
- আমার

The mobile nav and any sticky purchase bar must never overlap the page's last action, modal, or checkout submit button. Use safe-area insets and reserve bottom padding.

### Catalogue route decision
Keep the current `/plant-market#plant-catalogue` anchor as the catalogue entry point in this first redesign. Query/filter/sort state should be URL-synced only if compatible with the existing component and navigation behavior. Do not introduce a new route without approval.

---

## 5. Responsive wireframes

Legend: `[ ]` = control or card; `( )` = secondary action; `{ }` = content area. These are structural wireframes, not final colours, font sizes or exact copy.

### Screen 1 — Plant Market Home

#### Desktop (1440px)

```text
┌──────────────────────────────────────────────────────────────────────────────────────────────┐
│ [AGRIVA logo] Plant Market     Shop   Categories   Green Exchange       [ Search plants… ]   │
│                                                                         [Account] [Plant Cart]│
├──────────────────────────────────────────────────────────────────────────────────────────────┤
│                                                                                              │
│  SMALL EYEBROW: AGRIVA · PLANT MARKET                  ┌───────────────────────────────────┐ │
│  A calmer, greener home                                │                                   │ │
│  Bring home a little more green.                       │     Large botanical product       │ │
│  Short Bangla-first description.                       │     photograph / editorial crop   │ │
│                                                       │                                   │ │
│  [গাছ আবিষ্কার করুন]  (Green Exchange)                 └───────────────────────────────────┘ │
│                                                                                              │
├──────────────────────────────────────────────────────────────────────────────────────────────┤
│  TRUST / SERVICE FACTS — only verified facts; hide unsupported claims                       │
├──────────────────────────────────────────────────────────────────────────────────────────────┤
│  SHOP BY CATEGORY                                      [সব ক্যাটাগরি দেখুন]                  │
│  [Category image] [Category image] [Category image] [Category image] [Category image]        │
│  Category name    Category name    Category name    Category name    Category name            │
├──────────────────────────────────────────────────────────────────────────────────────────────┤
│  CURATED / FEATURED PLANTS                              [সব পণ্য দেখুন]                      │
│  [Product card] [Product card] [Product card] [Product card]                                 │
├──────────────────────────────────────────────────────────────────────────────────────────────┤
│  NEW ARRIVALS — only when created_at is reliable                                              │
│  [Product card] [Product card] [Product card] [Product card]                                 │
├──────────────────────────────────────────────────────────────────────────────────────────────┤
│  PLANT CARE / COMMUNITY                                 [Personal Garden] [Green Exchange]    │
├──────────────────────────────────────────────────────────────────────────────────────────────┤
│  Footer: support · policies · seller info · contact · Marketplace cross-link                 │
└──────────────────────────────────────────────────────────────────────────────────────────────┘
```

#### Mobile (390px)

```text
┌───────────────────────────────────┐
│ [AGRIVA] Plant Market   [Cart]    │
│ [ Search plants, seeds, pots… ]   │
├───────────────────────────────────┤
│ AGRIVA · PLANT MARKET             │
│ Bring home a little               │
│ more green.                       │
│ Bangla-first supporting copy.     │
│ [গাছ আবিষ্কার করুন]               │
│ (Green Exchange)                  │
│ ┌───────────────────────────────┐ │
│ │     Hero plant photograph     │ │
│ └───────────────────────────────┘ │
├───────────────────────────────────┤
│ Verified service facts (if any)   │
├───────────────────────────────────┤
│ Shop by category       [সব দেখুন]│
│ [Cat] [Cat] [Cat] →               │
├───────────────────────────────────┤
│ Featured plants       [সব পণ্য]  │
│ [Product]       [Product]         │
│ [Product]       [Product]         │
├───────────────────────────────────┤
│ New arrivals (if reliable)        │
│ [Product]       [Product]         │
├───────────────────────────────────┤
│ Care / Community links            │
├───────────────────────────────────┤
│ Footer / policies                 │
├───────────────────────────────────┤
│ Home  গাছ খুঁজুন  বিনিময়  Cart  আমি│
└───────────────────────────────────┘
```

**Home interaction notes**
- Header search opens/focuses catalogue search; search results should not create a separate unapproved backend.
- Hero image is editorial, but should use a real product image or approved brand imagery—not an invented stock guarantee.
- Category cards are generated from actual product taxonomy. Empty categories are hidden.
- Featured products are editorially curated only if there is a real curated source; otherwise label the section neutrally (e.g. “Plant Market picks”) only after owner approval. Do not label arbitrary first three rows “best sellers”.
- Trust strip is data-driven and may be omitted if no verified service facts are available.

### Screen 2 — Catalogue / Search state

#### Desktop (1440px)

```text
┌──────────────────────────────────────────────────────────────────────────────────────────────┐
│ [AGRIVA] Plant Market     Shop   Categories   [ Search by plant name…             ] [Cart]    │
├──────────────────────────────────────────────────────────────────────────────────────────────┤
│ Home / Plant Market / All plants                                                              │
│ Find your kind of green                                                                       │
│ [Search field................................................] [Search]                       │
│                                                                                              │
│ ┌──────────────────────┐  ┌────────────────────────────────────────────────────────────────┐ │
│ │ FILTERS              │  │ Showing N products       [Sort: Recommended             v]      │ │
│ │ Category             │  │ Active filters: [Category ×] [In stock ×] [Clear all]           │ │
│ │ ( ) All              │  ├────────────────────────────────────────────────────────────────┤ │
│ │ ( ) Category         │  │ [Product card] [Product card] [Product card] [Product card]     │ │
│ │ ( ) Category         │  │ Image       Image       Image       Image                       │ │
│ │                      │  │ Name        Name        Name        Name                        │ │
│ │ Price                │  │ ৳ price     ৳ price     ৳ price     ৳ price                     │ │
│ │ [min] — [max]        │  │ Stock       Stock       Stock       Stock                       │ │
│ │                      │  │ [View/Add]  [View/Add]  [View/Add]  [View/Add]                  │ │
│ │ Availability         │  ├────────────────────────────────────────────────────────────────┤ │
│ │ [ ] In stock         │  │ [Product card] [Product card] [Product card] [Product card]     │ │
│ │                      │  │                         [Load more / pagination]                │ │
│ │ [Clear filters]      │  └────────────────────────────────────────────────────────────────┘ │
│ └──────────────────────┘                                                                      │
└──────────────────────────────────────────────────────────────────────────────────────────────┘
```

#### Mobile (390px)

```text
┌───────────────────────────────────┐
│ [←] Plant Market          [Cart]  │
│ [ Search by plant name…       🔍 ]│
├───────────────────────────────────┤
│ All plants                         │
│ [Category] [Price] [Availability] │
│ [Filters] [Sort]                  │
│ N products · [Clear all]          │
├───────────────────────────────────┤
│ [Product card]   [Product card]   │
│ Image             Image            │
│ Name              Name             │
│ ৳ Price           ৳ Price          │
│ Stock             Stock            │
│ [View]            [View]           │
│                                   │
│ [Product card]   [Product card]   │
│ ...                               │
│ [আরও পণ্য দেখুন]                 │
├───────────────────────────────────┤
│ Home  গাছ খুঁজুন  বিনিময়  Cart  আমি│
└───────────────────────────────────┘

FILTER DRAWER (on tap):
┌───────────────────────────────────┐
│ Filters                      [×]  │
│ Category                          │
│ [ ] Actual category               │
│ Price range                       │
│ [Minimum]       [Maximum]         │
│ Availability                      │
│ [ ] In stock                      │
│ [Clear all]        [Apply filters]│
└───────────────────────────────────┘
```

**Catalogue interaction notes**
- P0 filters: existing text query, category, in-stock-only and supported sort choices (recommended/newest/price low/high).
- Do not show rating, indoor/outdoor, light, watering or pet-friendly filters until the catalogue data query exposes verified attributes.
- Preserve current wishlist as browser-local. Do not imply account-level cross-device sync.
- Desktop sidebar becomes a mobile bottom sheet/drawer with clear-all and apply.
- Empty results show query/category context and a clear reset action; load failure is distinct from empty catalogue.

### Screen 3 — Product Detail

#### Desktop (1440px)

```text
┌──────────────────────────────────────────────────────────────────────────────────────────────┐
│ [AGRIVA] Plant Market       Shop / Categories / Green Exchange             [Search] [Cart]   │
├──────────────────────────────────────────────────────────────────────────────────────────────┤
│ Home / Plant Market / Category / Product name                                                 │
│                                                                                              │
│ ┌────────────────────────────────────────────┐  ┌─────────────────────────────────────────┐ │
│ │                                            │  │ Category                                 │ │
│ │         Main product image                 │  │ Product name                             │ │
│ │                                            │  │ Scientific name (if present)             │ │
│ │                                            │  │ ৳ Price / unit                           │ │
│ │                                            │  │ Stock status                             │ │
│ │                                            │  │ Seller verification (if verified)       │ │
│ │                                            │  │ Quantity [-] 1 [+]                       │ │
│ │ [thumbnail] [thumbnail] [thumbnail]        │  │ [Add to Plant Cart] [Buy now]            │ │
│ └────────────────────────────────────────────┘  │ [♡ Save] [Share]                         │ │
│                                                 │ Delivery area only if provided           │ │
│                                                 └─────────────────────────────────────────┘ │
│                                                                                              │
│ ┌──────────────────────────────────────────────────────────────────────────────────────────┐ │
│ │ Product overview | Plant specifications | Care information | Seller | Reviews             │ │
│ │ Description and highlights                                                                  │ │
│ │ Size · Pot size · Age · Sunlight · Watering · Flowering season (only populated fields)      │ │
│ │ Usage instructions / origin / brand (only populated fields)                                │ │
│ │ Verified-buyer reviews + existing report/moderation behavior                               │ │
│ └──────────────────────────────────────────────────────────────────────────────────────────┘ │
│ Related products (existing relevance-ranked candidates)                                      │
└──────────────────────────────────────────────────────────────────────────────────────────────┘
```

#### Mobile (390px)

```text
┌───────────────────────────────────┐
│ [←] Plant Market          [Cart]  │
├───────────────────────────────────┤
│ Home / Plant Market / Product     │
│ ┌───────────────────────────────┐ │
│ │                               │ │
│ │      Product image            │ │
│ │                               │ │
│ └───────────────────────────────┘ │
│ [thumb] [thumb] [thumb]           │
│ Category                          │
│ Product name                      │
│ Scientific name (optional)        │
│ ৳ Price / unit                    │
│ Stock status · Seller verified   │
│ [♡ Save] [Share]                  │
├───────────────────────────────────┤
│ Overview | Specs | Care | Reviews │
│ Description                       │
│ Size / Pot / Age                  │
│ Sunlight / Water / Season         │
│ Seller details                    │
│ Verified buyer reviews            │
│ Related plants                    │
├───────────────────────────────────┤
│ ৳ Price       [Add to Cart]       │  ← sticky purchase bar, if not obstructive
├───────────────────────────────────┤
│ Home  গাছ খুঁজুন  বিনিময়  Cart  আমি│
└───────────────────────────────────┘
```

**Product detail interaction notes**
- Gallery, seller verification, review submission eligibility and report action remain intact.
- Quantity selection respects current stock and maximum quantity.
- Sticky buy bar must not duplicate/conflict with the inline add-to-cart control or cover review form actions.
- Care facts appear only when supplied. Do not convert unstructured highlights into factual care instructions without review.

### Screen 4 — Plant Market Cart

#### Desktop (1440px)

```text
┌──────────────────────────────────────────────────────────────────────────────────────────────┐
│ [AGRIVA] Plant Market                                      [Continue shopping] [Account]      │
├──────────────────────────────────────────────────────────────────────────────────────────────┤
│ ← Continue shopping                                                                            │
│ Your Plant Market cart                                                                        │
│                                                                                              │
│ ┌─────────────────────────────────────────────────────┐  ┌─────────────────────────────────┐ │
│ │ Product image  Product name                         │  │ ORDER SUMMARY                   │ │
│ │               ৳ price / unit                        │  │ Items subtotal                  │ │
│ │               Stock / unavailable message           │  │ ৳ subtotal                      │ │
│ │               [-] quantity [+]       [Remove]       │  │ Delivery calculated at checkout │ │
│ ├─────────────────────────────────────────────────────┤  │                                 │ │
│ │ Product image  Product name                         │  │ [Proceed to Checkout]           │ │
│ │               ৳ price / unit                        │  │ [Continue shopping]             │ │
│ │               Stock / unavailable message           │  └─────────────────────────────────┘ │
│ │               [-] quantity [+]       [Remove]       │                                      │
│ └─────────────────────────────────────────────────────┘                                      │
│ Empty state / load error / unavailable line state as applicable                              │
└──────────────────────────────────────────────────────────────────────────────────────────────┘
```

#### Mobile (390px)

```text
┌───────────────────────────────────┐
│ [←] Plant Market Cart             │
├───────────────────────────────────┤
│ Product image                     │
│ Product name                      │
│ ৳ price / unit · stock state      │
│ [-] quantity [+]       [Remove]   │
├───────────────────────────────────┤
│ Product image                     │
│ Product name                      │
│ ৳ price / unit · stock state      │
│ [-] quantity [+]       [Remove]   │
├───────────────────────────────────┤
│ Summary                           │
│ Subtotal                   ৳ ...  │
│ Delivery charge: checkout info   │
│ [Checkout করুন]                  │
│ [আরও গাছ দেখুন]                 │
├───────────────────────────────────┤
│ Home  গাছ খুঁজুন  বিনিময়  Cart  আমি│
└───────────────────────────────────┘
```

**Cart interaction notes**
- Keep line quantity, remove, unavailable and loading/error feedback.
- Preserve account login gate and separate Marketplace cart link.
- The current cart page says delivery charge/final price is shown at checkout. Do not estimate it in cart.
- Disable checkout if any line is inactive or over available stock.
- Ensure mobile bottom navigation does not cover the checkout CTA.

### Screen 5 — Plant Market Checkout

#### Desktop (1440px)

```text
┌──────────────────────────────────────────────────────────────────────────────────────────────┐
│ [AGRIVA] Plant Market                                               Secure Plant Market Checkout│
├──────────────────────────────────────────────────────────────────────────────────────────────┤
│ ← Back to Plant Cart                                                                           │
│ Checkout                                                                                      │
│                                                                                              │
│ ┌────────────────────────────────────────────────────────┐  ┌───────────────────────────────┐ │
│ │ DELIVERY INFORMATION                                   │  │ ORDER SUMMARY                 │ │
│ │ Full name [.........................................]  │  │ Product × quantity            │ │
│ │ Mobile [............................................]  │  │ ৳ line total                  │ │
│ │ Division [............................]               │  │                               │ │
│ │ District [............................]               │  │ Subtotal                      │ │
│ │ Upazila [.............................]               │  │ Delivery fee / final total    │ │
│ │ Union / area [........................]               │  │ only if existing response     │ │
│ │ Village / road / house [.........................]     │  │ exposes it before submit      │ │
│ │ Landmark (optional) [...........................]      │  │                               │ │
│ │ Postal code (optional) [.........................]     │  │ Payment: Cash on Delivery     │ │
│ │ Delivery instructions (optional) [..............]      │  │                               │ │
│ │                                                        │  │                               │ │
│ │ [Confirm Cash on Delivery order]                       │  │                               │ │
│ └────────────────────────────────────────────────────────┘  └───────────────────────────────┘ │
│ Error / validation / submitting / confirmed order states                                         │
└──────────────────────────────────────────────────────────────────────────────────────────────┘
```

#### Mobile (390px)

```text
┌───────────────────────────────────┐
│ [←] Plant Market Checkout         │
├───────────────────────────────────┤
│ DELIVERY INFORMATION              │
│ Full name [.....................] │
│ Mobile [........................] │
│ Division [......................] │
│ District [......................] │
│ Upazila [.......................] │
│ Union / area [..................] │
│ Village / road / house [........] │
│ Landmark (optional) [...........] │
│ Postal code (optional) [.........]│
│ Instructions (optional) [.......]│
├───────────────────────────────────┤
│ ORDER SUMMARY                     │
│ Product × quantity         ৳ ...  │
│ Subtotal                   ৳ ...  │
│ Delivery / total only when known  │
│ Payment: Cash on Delivery        │
│ [Confirm COD order]              │
├───────────────────────────────────┤
│ Confirmation state after success  │
│ [আমার Plant Market Orders]       │
├───────────────────────────────────┤
│ Home  গাছ খুঁজুন  বিনিময়  Cart  আমি│
└───────────────────────────────────┘
```

**Checkout interaction notes**
- Preserve all currently required fields, mobile-number normalization/validation, COD-enabled setting, idempotency, server-side stock validation and multi-seller order behavior.
- Keep submit disabled while busy or cart is empty/inactive.
- Show server validation errors accessibly beside or above the form.
- Do not show a delivery estimate or delivery-fee split until the current checkout RPC/API can reliably provide it. This is a design/data question, not a reason to alter order calculations in the visual redesign.
- On success, show order confirmation and link to Plant Market order history.

---

## 6. Shared component and responsive rules

- Page max width: align to the shared AGRIVA content width; generous desktop whitespace without oversized hero height.
- Product grids: 4 columns at wide desktop, 3 at medium desktop/tablet, 2 on common mobile widths; 1 column only if card content becomes cramped.
- Touch targets: aim for at least 44px; keep visible focus rings.
- Mobile: reserve bottom padding for fixed navigation; sticky buy bar sits above it and is hidden when it would conflict with dialogs or checkout.
- Images: fixed aspect ratio, responsive sizes, lazy-load below-the-fold images, priority-load only the true hero image.
- Typography: Bangla-first body copy; avoid long all-English headings if they push the actual products below the fold.
- States to design for every page: loading, empty, error, success, unavailable/out-of-stock and logged-out where relevant.
- Accessibility: semantic landmarks, heading order, labels, aria-live status feedback, keyboard operation, reduced motion and tested contrast.

## 7. Existing functionality map — do not regress

| Journey | Existing behavior to preserve |
|---|---|
| Home | Ranked product query + fallback; category chips; product links; SEO ItemList and breadcrumbs; Green Exchange / seller entry points |
| Catalogue | Shared MarketplaceCore in Plant Market mode; search, category, sorting, in-stock filter, browser-local wishlist, pagination/load more and Plant Market-specific add-to-cart API |
| Product detail | Canonical slug redirect; product gallery; stock and price; seller verification; reviews and verified-buyer review form; review reporting; related products; structured data; share; add-to-cart / buy now |
| Cart | Login gate; Plant Market cart API; quantity update; remove; stock/status checks; subtotal; isolated cart |
| Checkout | Required delivery address; Bangladesh mobile validation; COD setting; idempotency; server-side checkout finalization; success state |
| Orders | Buyer-scoped Plant Market order history; status progress; COD/payment status; empty/error states |
| Cross-storefront | Marketplace remains visually and functionally unchanged; Plant Market actions never route to Marketplace cart/order by mistake |

## 8. Recommended implementation scope after approval

**P0 — First redesign release**
- Apply approved AGRIVA token mapping and header/navigation shell.
- Home: refine hero hierarchy, category discovery, real product collections, verified trust strip.
- Catalogue: prominent search, clear filter/sort controls and improved responsive product cards.
- Product detail: stronger image/price/stock/seller hierarchy and scannable verified plant facts.
- Cart and Checkout: clearer summary, validation and state hierarchy without changing calculations or business rules.
- Responsive, keyboard, contrast, image-performance and regression QA.

**P1 — Only if current data supports it**
- Need-based plant collections and filters.
- Structured plant care profile.
- More explicit seller profile context.
- Personal Garden handoff only if already supported.

**P2 — Separate product scope**
- Plant Finder, structured attribute collection, account-synced wishlist, comparison, new care reminders, delivery/replacement policy or schema/API work.

## 9. Open questions for owner approval

1. Is there a separate official AGRIVA Brand Kit (Figma/PDF) that should supersede the current repository token audit?
2. Should Plant Market header use the full wordmark + tagline, or compact wordmark with a “Plant Market” descriptor?
3. Approve the proposed five-screen information architecture and P0/P1/P2 scope?
4. Should the catalogue remain an anchor section on the homepage for this release, or should a dedicated catalogue route be proposed separately?
5. Is there an approved delivery charge / delivery estimate / damaged-plant policy that can be surfaced to customers?

---

## 10. Source files inspected

- `app/globals.css`
- `app/layout.tsx`
- `public/branding/agriva-agriculture-brand-logo.svg`
- `app/plant-market/page.tsx`
- `app/plant-market/[slug]/page.tsx`
- `app/plant-market/cart/page.tsx`
- `app/plant-market/checkout/page.tsx`
- `app/plant-market/orders/page.tsx`
- `components/marketplace/MarketplaceCore.tsx`
- `components/plant-market/PlantMarketCartClient.tsx`
- `components/plant-market/PlantMarketCheckoutClient.tsx`
- `components/plant-market/PlantMarketMobileNav.tsx`
- `app/api/plant-market/cart/route.ts`
- `app/api/plant-market/checkout/route.ts`
- `tailwind.config.js`

**Review gate:** This document completes the audit and first-pass responsive wireframes. No application code was changed. Implementation remains blocked until the owner reviews the wireframes and confirms the open decisions above.
