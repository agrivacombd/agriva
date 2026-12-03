# AGRIVA repository audit — Creative Studio / Photo Frame Maker

**Audit date:** 2026-12-03  
**Repository:** `agrivacombd/agriva`  
**Default branch:** `main`  
**Audited implementation branch:** `feature/agriva-creative-studio`  
**Main baseline SHA:** `8e4c51225557a3ccb051e071200fa0f538274dee`  
**Feature baseline SHA:** `a23c3953e820bd9d80664e936c0f6631156e273f`  
**Scope:** repository-wide architecture and inventory review, with focused code-path review of the Photo Frame Maker, SEO landing-page CMS, authorization, analytics, sitemap/robots, database migration conventions, CI and deployment configuration.

## 1. Executive summary

AGRIVA is an established Next.js/Supabase agriculture platform, not a greenfield application. Creative Studio must be implemented as an additive product area and must reuse the platform's existing authentication, authorization, editorial workflow, consent, analytics, navigation, metadata and release practices. It must not introduce a parallel admin identity system, bypass database policies, or change existing marketplace, checkout, seller, farmer, jobs, content or admin workflows.

The current feature branch already contains a working browser-based photo-frame editor and an initial SEO surface. It is a draft PR (#492), not merged or deployed. The latest GitHub Actions run inspected during this audit (#46973766417) completed all three jobs successfully: `quality`, `Local Supabase Auth + PostgREST integration`, and `Authenticated Plant Market seller verification E2E`. The Vercel check is separately failing because the connected account exceeded its daily deployment limit; this is not an application build failure. The successful GitHub Actions production build is the build evidence available for this branch.

## 2. Repository inventory and architecture

The default-branch recursive Git tree contained **1,157 entries** (including directories and files). The inspected repository inventory includes:

| Area | Inventory |
|---|---:|
| App Router page files | 158 |
| API route handlers | 46 |
| Admin page files | 34 |
| TypeScript/TSX component files | 102 |
| `lib/` files | 94 |
| Supabase migration SQL files | 162 |
| Test/smoke/browser-QA/audit scripts | 130 |
| Markdown/documentation files under `docs/` | 65 |
| GitHub Actions workflows | 8 |

The platform covers public marketing and knowledge pages, bilingual routes, AI assistance, search and visual search, agriculture calculators, crop/disease knowledge, jobs/CV builder, farmer/farm workspaces, marketplace and Plant Market, carts/checkout/orders, seller and reseller operations, Green Exchange/Green Living, admin and super-admin workspaces, and 46 API route handlers.

### Stack and runtime

- Next.js **16.4.5**, React **19.3.1**, TypeScript strict mode, Tailwind CSS.
- Supabase PostgreSQL, Auth, PostgREST and Storage; `@supabase/ssr` is used for request-aware sessions.
- Node.js 20 in CI; `npm ci` from the lockfile.
- Vercel is the configured primary deployment target; Netlify configuration is also present.
- `vercel.json` sets `trailingSlash: false`; new canonical routes should follow the existing no-trailing-slash convention.
- Root layout owns Organization and WebSite structured data, global metadata, PWA registration, SiteChrome, GA4, Meta Pixel and growth verification.
- `proxy.ts` handles locale request context and Supabase refresh-token recovery. Private responses are marked no-store when auth cookies are involved.

### Database and authorization guardrails

- The repository contains 162 forward-only Supabase SQL migrations. Existing architecture documentation requires unique migration versions newer than the highest applied production version; applied migrations must not be edited or reused.
- RLS and SQL grants are both required. Security-definer functions need a fixed search path, narrow purpose, explicit authorization and restricted EXECUTE grants.
- Admin pages and APIs use `lib/admin/authz.ts` and named capabilities. The SEO page API uses `content.read`, `content.edit` and `content.publish`.
- The current SEO CMS migration grants public access only to specified editorial fields and uses RLS. Any new frame-template, asset or community table must receive its own least-privilege grants and policies.
- Do not use the Supabase service-role key in browser code. Do not treat a hidden admin UI as an authorization boundary.

### CI and release system

The main CI workflow runs locked dependency installation, production dependency audit, lint, TypeScript, numerous domain-specific regression scripts, a production build, isolated Supabase Auth/PostgREST integration, migration checks and Playwright browser QA. Additional workflows cover blog CI, bulk RFQ, Green Living, product moderation, Plant Market release and Supabase backup/restore operations.

The feature branch's latest inspected Actions run **46973766417** completed successfully:
- `quality`: success, including npm audit production check, lint, TypeScript, the repository regression suite and `npm run build`.
- `Local Supabase Auth + PostgREST integration`: success, including isolated Supabase, migration checks, app build and desktop/mobile browser QA for the existing tested flow.
- `Authenticated Plant Market seller verification E2E`: success.

These workflows validate the repository and existing tested journeys. They do **not** yet constitute an end-to-end browser test of the new photo editor's upload, crop, export and sharing interactions.

## 3. Existing Creative Studio implementation

### Current user-facing behavior

- Public entry point: `/photo-frame-maker`; the product identity remains AGRIVA Creative Studio and the public-facing name is AGRIVA Photo Frame Maker.
- The editor is a client-side canvas experience with 18 code-defined frame choices across farmer identity, harvest, gardening/nature, business and education/innovation.
- Users can upload JPG/PNG/WEBP files up to 12 MB, position and zoom the photo, add optional name/district/upazila/identity/message fields, and export PNG or JPG.
- Output canvases are portrait 1080×1350, square 1080×1080, story 1080×1920 and landscape 1200×630.
- Image processing is in the browser; no account is required for the editor.
- Native file sharing is attempted where supported. Facebook/WhatsApp share actions open URL-based sharing flows; in some cases the user must attach the downloaded image manually.
- Consent-aware GA4 event instrumentation is present for key interactions. Static strings/frame IDs are sent, not the uploaded photo or personal text fields.

### Existing discovery and content surface

- Main landing page has metadata, canonical, Open Graph/Twitter, WebPage, BreadcrumbList and SoftwareApplication JSON-LD.
- Nine static category landing pages exist: farmer, plant, harvest, agriculture identity card, gardening, agriculture student, agri entrepreneur, nursery and smart farming.
- Four static frame detail routes exist under `/photo-frame-maker/[slug]`.
- Category/detail links can preselect a frame through the `?frame=` query parameter.
- Sitemap, robots, navigation and a permanent root redirect from `/creative-studio` have been added.
- The existing SEO Landing Pages CMS has an editorial workflow and quality checks; the feature branch extends its admin label/help and supports published CMS content on the nested frame-detail route.
- No new database migration was added for the editor's frame definitions or frame artwork.

### Existing feature branch footprint

The draft PR #492 currently changes 23 files and reports 79 commits ahead of main. The changes include the editor, category/detail routes, metadata, sitemap/robots, navigation, redirect, SEO CMS UI guidance and regression tests. This audit does not treat the PR as merged or production-ready solely because CI is green.

## 4. Findings and risks

| Priority | Finding | Impact / required action |
|---|---|---|
| P0 — release gate | PR #492 remains draft and unmerged. Vercel deployment is blocked by the account's daily deployment rate limit. | Keep production unchanged. Use GitHub Actions evidence; resolve deployment capacity before preview/live verification. |
| P1 — architecture | Frame definitions are duplicated between the editor's `FRAMES` array, `FRAME_DETAILS` and category configuration files. | Establish one typed frame registry and validate IDs/slugs/category references to prevent content drift. |
| P1 — requested capability | Frame templates and their artwork are code-managed; there is no dedicated admin CRUD, asset upload, versioning or publish lifecycle for templates. | Add a separate secure template-management domain. Do not overload the SEO page CMS as the template database. |
| P1 — CMS freshness | The nested detail route uses `generateStaticParams` for the four built-in slugs while also querying the CMS. Generated routes can be prerendered, so publishing/unpublishing CMS overrides may not become visible immediately without dynamic rendering or explicit cache invalidation. | Define and test the desired publish freshness contract; use dynamic rendering or authenticated publish-time revalidation as appropriate. |
| P1 — structured data | The generic `buildLandingPageStructuredData` helper creates an Agriculture Knowledge/`/blog` breadcrumb. The CMS frame detail page visibly uses Photo Frame Maker breadcrumbs. | Add a configurable breadcrumb trail so visible navigation and JSON-LD are consistent. |
| P1 — test coverage | Current new frame smoke tests assert source strings and TypeScript transpilation; they do not exercise the real upload/crop/export/share UI in a browser. | Add dedicated Playwright tests with generated fixture images and verify output MIME type/dimensions and share fallbacks. |
| P2 — image resilience | Upload checks MIME type and 12 MB size but has no explicit decoded pixel/dimension budget. Export object URLs are revoked immediately after triggering download. | Add safe decoded-dimension limits, clear failure states and browser-tested download URL lifecycle. |
| P2 — accessibility | Canvas interaction is pointer-based; the upload input is visually hidden and relies on a separate trigger button. Keyboard alternatives and assistive-technology behavior need explicit QA. | Add keyboard-operable positioning controls, explicit accessible naming/status and automated/manual accessibility checks. |
| P2 — SEO quality | The category pages have unique introductory copy and FAQs, but their templates are static and some config fields (for example `useCases`) are not rendered. Indexability is not currently tied to a content-review gate for these code-managed pages. | Review every indexable category for unique user value, rendered content, internal links and thin/duplicate intent before indexing. |
| P2 — social previews | Detail routes currently reuse the general AGRIVA share image unless a CMS hero image is supplied. | Create frame-specific OG assets or deterministic share-card generation and verify social crawler previews. |
| P2 — product scope | There is no community submission/gallery/moderation workflow, embeddable gallery/code generator, Search Console/Bing reporting or dedicated Creative Studio analytics dashboard. | Treat these as explicit future phases with privacy, security and access-control requirements. |

### Preserved behavior constraints

- Do not alter existing checkout, COD, payment, order, stock, seller approval, role membership, admin authorization, content publishing or backup workflows.
- Do not change site-wide trailing slash behavior.
- Do not expose private photos by default or upload images to the server without explicit product consent.
- Do not describe an identity-card-style frame as a government ID, license or professional certificate.
- Do not invent agricultural facts, endorsements, search volume, rankings or AI-citation outcomes.
- Keep all new editorial copy subject to source and review standards in `docs/content/AGRIVA_SEO_AEO_GEO_ARTICLE_STANDARD.md`.

## 5. Audit conclusion

The existing stack provides suitable foundations for a phased implementation: Next.js App Router, Supabase, capability-based admin APIs, a reviewed SEO CMS, consent-aware analytics, sitemap/robots infrastructure and substantial CI coverage. The project should proceed additively, beginning with stabilization of the current editor and a single source of truth for frames, then secure template administration, content/discovery, sharing/embedding, optional community features, measurement and final release QA.

No production database mutation, merge or deployment was performed as part of this audit.
