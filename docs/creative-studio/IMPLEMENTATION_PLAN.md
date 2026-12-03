# AGRIVA Creative Studio — phased implementation plan

**Status:** Approved implementation baseline / phase gates  
**Prepared:** 2026-12-03  
**Base feature branch:** `feature/agriva-creative-studio` at `a23c3953e820bd9d80664e936c0f6631156e273f`  
**Product identity:** AGRIVA Creative Studio  
**Public name:** AGRIVA Photo Frame Maker  
**Primary public URL:** `/photo-frame-maker` (no trailing slash, matching `vercel.json`)

## Operating rules

1. Finish the current phase's implementation, tests, validation and documentation before starting the next phase.
2. Make one clearly named Git commit per completed phase. A phase commit must contain only that phase's scoped implementation and documentation; do not squash phase commits together.
3. Keep the existing feature branch/PR unmerged until its full acceptance gates pass. Do not deploy to production from this work.
4. Preserve current public routes and existing AGRIVA behavior. New database work is additive and forward-only.
5. For every DB change, add a new unique timestamped migration, RLS/least-privilege grants, rollback/restore notes where feasible, and an isolated Supabase integration test.
6. Use existing `requireAdminPage` / `requireAdminApi` capabilities, audit mechanisms and reviewed publishing workflow. Never rely on UI visibility for security.
7. Do not upload or publish user photos by default. Community features, if enabled, require explicit opt-in and moderation.
8. No thin or near-duplicate SEO pages. Index only pages with unique, reviewed content and useful internal links. No fabricated E-E-A-T, local service claims, agronomic facts, citations or search metrics.
9. A green GitHub build is not a Vercel deployment. A Vercel quota failure is not an application build failure. Report these separately.
10. Keep a phase evidence record: commit SHA, changed files, test commands, CI run URL, results, known limitations and deployment state.

## Dependency order and phase gates

### Phase 0 — Repository audit and implementation plan
**Status: completed in this commit.**

Deliverables:
- Repository inventory and architecture review.
- Focused audit of the editor, SEO CMS, admin authorization, analytics consent, database migration conventions, sitemap/robots and CI.
- Findings, risks, dependency order and measurable acceptance criteria.

Exit gate: audit and plan are committed and reviewed. No product code is changed in this phase.

### Phase 1 — Stabilize the current editor and release baseline
**Goal:** make the existing 18-frame browser editor predictable, accessible, resilient and directly testable before adding new product systems.

Scope:
- Establish a typed single source of truth for frame IDs, categories, frame metadata, public detail slugs and deep-link mappings; remove inconsistent duplicated definitions without changing the current visible frames.
- Fix CMS frame-detail rendering freshness and breadcrumb/JSON-LD consistency.
- Harden local image handling: MIME/size/dimension limits, image decode errors, object URL cleanup, export/download lifecycle and state reset.
- Verify 4 output sizes and PNG/JPG exports; preserve local-only image processing.
- Improve keyboard and screen-reader operation for upload, crop positioning, zoom, frame selection, status messages and responsive editor layout.
- Add editor-specific Playwright coverage with synthetic images. Verify file rejection, valid upload, crop/zoom, frame deep-link selection, all output dimensions, PNG/JPG MIME, download and share fallback.
- Add a feature-specific smoke test and update user-facing help/known limitations.

Acceptance criteria:
- Existing 18 frame IDs and current editor features continue to work.
- Every detail/category CTA selects the intended frame.
- Valid uploads render; invalid type, oversized file and excessive decoded dimensions fail safely.
- Exported blobs have the requested format and exact canvas dimensions.
- Keyboard and mobile touch workflows are testable.
- New tests pass locally and in GitHub Actions; build, lint and TypeScript pass.
- No production deployment or schema mutation is required in this phase unless a separately justified blocker is found.

### Phase 2 — Frame template and artwork management
**Goal:** move templates from hard-coded arrays into an admin-managed, versioned catalogue without breaking existing frame URLs or IDs.

Scope:
- Design a normalized frame/category/asset model with stable IDs, slug history, ordering, locale, audience, theme, canvas compatibility and status/version fields.
- Add a new forward-only Supabase migration; define RLS, explicit grants, Storage bucket policies and audit events.
- Build admin CRUD using existing capability guards and confirmation patterns: draft, preview, review, approve, publish, unpublish/archive and restore/version history.
- Support image/overlay assets with validated MIME, size, dimensions and safe storage paths.
- Seed/migrate the current 18 templates into the new model; maintain a deterministic fallback during rollout.
- Add admin and public API tests, RLS/Storage tests and migration reconciliation notes.

Acceptance criteria:
- All existing frame IDs and public routes resolve to the same template after migration.
- Unauthorized users cannot read private drafts or mutate templates/assets.
- Published templates are public; drafts remain private.
- Template edits are auditable and versioned; failed writes do not corrupt the published version.
- Existing editor works when the database is unavailable using the documented fallback.
- Isolated Supabase tests, browser admin CRUD tests, build and all relevant regression tests pass.

### Phase 3 — SEO, AEO and GEO content architecture
**Goal:** make the public landing/detail/category surface maintainable, useful and technically consistent.

Scope:
- Keep the agreed main URL and current category URLs; review every route for unique search intent and sufficient visible content.
- Consolidate metadata/content definitions with the frame registry/CMS and eliminate title/FAQ/breadcrumb drift.
- Admin-manage category and detail copy, metadata, canonical, OG/Twitter image, FAQ, source links, related routes, author/reviewer and review dates through a safe reviewed workflow.
- Enforce canonical path ownership, noindex rules, visible FAQ/schema parity, valid JSON-LD, unique H1/title and internal-link validation.
- Fix dynamic publication freshness and sitemap inclusion/exclusion for draft, approved, published and noindex pages.
- Preserve `/creative-studio` permanent redirect and no-trailing-slash canonical convention.
- Add evidence-backed Bengali/English/Banglish copy. State AGRIVA's Bangladesh agricultural-technology context without unsupported company, reach, service or agronomic claims.

Acceptance criteria:
- Each indexable page has unique useful content and a clear intent; thin pages remain noindex or unpublished.
- Visible breadcrumb equals BreadcrumbList; visible FAQ equals FAQPage when emitted.
- Canonical, metadata, robots and sitemap agree for every status.
- Published edits/unpublishes are reflected within the documented cache SLA without a redeploy.
- Every internal link resolves; unsafe external URLs are rejected.
- CMS review/publish permissions and source/author claims are verified.
- SEO smoke tests, CMS API/workflow tests, sitemap/robots tests, build and browser QA pass.

### Phase 4 — Export, sharing and embeddable gallery
**Goal:** make generated designs easy to share while being explicit about platform limitations.

Scope:
- Generate frame-specific share previews/OG images and social crawler-safe public metadata.
- Improve native Web Share file handling and robust fallbacks for browsers without file sharing.
- Provide deterministic deep links to a selected published frame and optional preselected format.
- Build an embeddable public gallery/widget with responsive sizing, safe origin configuration, accessible controls and copyable embed code.
- Keep Facebook/WhatsApp behavior honest: open the platform share flow and explain when the user must attach the downloaded image manually.
- Add share/export tests across desktop/mobile browsers.

Acceptance criteria:
- Social previews render the intended frame and metadata for the canonical URL.
- Deep links open the correct published frame and reject unknown/unpublished IDs.
- Embed code works on an external test page, does not expose admin APIs or private assets and is keyboard accessible.
- Share fallbacks never claim that a photo was posted when only a URL was shared.
- Browser tests pass on supported desktop/mobile contexts.

### Phase 5 — Optional community gallery and moderation
**Goal:** allow user-submitted designs only through a privacy-first, moderated workflow.

Scope:
- Define explicit consent, visibility, terms, attribution, retention and deletion behavior before implementation.
- Add submission records and private Storage staging with least-privilege RLS.
- Add moderation queue, approve/reject/request changes, report abuse, remove/unpublish and audit history.
- Public gallery shows approved submissions only; private images are never enumerable.
- Add rate limits, abuse controls, image validation, metadata stripping and safe rendering.

Acceptance criteria:
- No submission becomes public without explicit user consent and authorized moderation.
- Anonymous users cannot enumerate private uploads or access moderation endpoints.
- User deletion/report/moderation transitions are audited and tested.
- Storage and DB policies pass isolated Supabase security tests.
- Public gallery is accessible, responsive and only displays approved content.

### Phase 6 — Analytics, search measurement and GEO reporting
**Goal:** measure real product use and search outcomes without collecting personal image/content data.

Scope:
- Define an event taxonomy for editor funnel, frame choice, upload success/failure, export, share method, embed usage and moderation.
- Preserve existing consent gating; send no names, locations, messages, image bytes or personally identifying data.
- Add a Creative Studio dashboard using aggregated events and existing admin capabilities.
- Integrate Search Console/Bing data only when credentials and supported APIs are available; store least-privilege credentials server-side.
- Track page/query impressions, clicks and conversions; report AI visibility as observed evidence, never a guaranteed outcome.

Acceptance criteria:
- Events are not emitted before required consent and contain no user-entered fields.
- Dashboard aggregates are reproducible and permission-protected.
- External search integrations handle missing credentials/rate limits and do not block core editor use.
- Reports clearly distinguish observed data, estimates and unavailable metrics.

### Phase 7 — Final security, accessibility, performance and release verification
**Goal:** prove the integrated product is ready for controlled release.

Scope:
- Full regression suite, clean production build, typecheck, lint, dependency audit and migration replay.
- Desktop/mobile Playwright for editor, admin template management, CMS publishing, embed and gallery if included.
- Accessibility audit, image memory/performance checks, Core Web Vitals review and security review of API/RLS/Storage.
- Preview deployment, route/canonical/redirect/sitemap/robots/social-preview verification and rollback runbook.
- Production deployment only after deployment quota/access is available and explicit release approval is recorded.

Acceptance criteria:
- All required CI jobs green; no unreviewed critical/high security issue.
- No regression in existing AGRIVA workflows.
- All migrations apply to an isolated production-shaped schema and backup/restore path is documented.
- Preview tests and live smoke checks pass.
- Deployment SHA and rollback procedure are recorded. Until then, status remains “not deployed”.

## Per-phase commit and reporting convention

Use one commit for each phase, for example:

- `docs(creative-studio): phase 0 repository audit and plan`
- `feat(creative-studio): phase 1 editor stabilization`
- `feat(creative-studio): phase 2 template management`
- `feat(creative-studio): phase 3 SEO and CMS architecture`
- `feat(creative-studio): phase 4 sharing and embed gallery`
- `feat(creative-studio): phase 5 moderated community gallery`
- `feat(creative-studio): phase 6 analytics and search measurement`
- `test(creative-studio): phase 7 release verification`

A phase is complete only when its acceptance criteria, relevant automated tests, CI checks and documentation are complete. If a required external dependency (for example, deployment quota or Search Console credentials) is unavailable, record it as blocked and do not claim that dependent behavior is complete.

## Current baseline evidence

- Draft PR: https://github.com/agrivacombd/agriva/pull/492
- GitHub Actions run: https://github.com/agrivacombd/agriva/actions/runs/46973766417
- Latest inspected run: all three jobs passed, including quality/build, isolated Supabase integration and authenticated Plant Market browser E2E.
- Vercel deployment check: blocked by `api-deployments-free-per-day` (>100 deployments/day). Resolve this independently before preview/live verification.
- No merge, production deployment or production database mutation has been performed by this audit/plan phase.
