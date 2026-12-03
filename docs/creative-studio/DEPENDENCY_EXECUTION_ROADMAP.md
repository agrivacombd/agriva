# AGRIVA Creative Studio — dependency-driven execution roadmap

**Prepared:** 2026-12-03  
**Branch:** `feature/agriva-creative-studio`  
**Planning baseline:** `c3ec9fa45f2873360e50b2a03c6cff8ff9f18480`  
**Purpose:** make the implementation order, hard dependencies, parallel work, phase gates and release blockers explicit.

## 1. Governing sequence

```mermaid
flowchart TD
  P0["P0 Audit, architecture and plan"] --> G0{"P0 CI and review green?"}
  G0 -->|yes| P1["P1 Editor stabilization + canonical frame registry"]
  G0 -->|no| FIX0["Fix audit/CI findings"] --> G0
  P1 --> G1{"Editor browser tests, build and regression green?"}
  G1 -->|yes| P2["P2 Template catalogue, artwork storage and admin CRUD"]
  G1 -->|no| FIX1["Fix editor regressions"] --> G1
  P2 --> G2{"RLS, storage, migration and CRUD tests green?"}
  G2 -->|yes| P3["P3 SEO/CMS/category/detail/article publishing"]
  G2 -->|no| FIX2["Fix security/data model"] --> G2
  P3 --> G3{"Canonical, schema, indexability and publish freshness verified?"}
  G3 -->|yes| P4["P4 Sharing, social preview and embed"]
  G3 -->|yes| P5["P5 Opt-in community and moderation"]
  P4 --> P6["P6 Consent-aware analytics and search reporting"]
  P5 --> P6
  P6 --> P7["P7 Integrated security, performance, accessibility and release QA"]
  P7 --> G7{"All acceptance gates green and release approved?"}
  G7 -->|no| FIX7["Fix and rerun affected gates"] --> P7
  G7 -->|yes| RELEASE["Controlled preview, then approved production release"]
```

Phase 4 and Phase 5 may proceed in parallel after the shared Phase 2 and Phase 3 contracts are stable. Phase 6 event taxonomy design can start during Phase 1, but full dashboards/integrations must wait until event names, frame IDs, published route semantics and consent behavior are stable.

## 2. Cross-cutting dependencies (must be settled once)

| Shared contract | Owner phase | Required by | Must define |
|---|---|---|---|
| Stable frame identity | P1/P2 | P2–P6 | Immutable ID, category ID, locale, slug history, frame version, status |
| Frame registry API/type | P1/P2 | Editor, category pages, detail pages, embed, analytics | One typed read contract; no duplicated hard-coded definitions |
| Template artwork/storage | P2 | P4/P5 | Asset ownership, MIME/size/dimension limits, public/private paths, cache headers, version |
| Publish lifecycle | P2 | P3/P4/P5 | Draft → review → approved → published → unpublished/archived; actor/audit trail |
| Admin authorization | Existing AGRIVA capability system; reused in P2 | P2/P3/P5/P6 | Named capabilities, server-side guard, RLS and Storage policies |
| Canonical URL contract | P3 | P4/P6/P7 | One canonical route per public page; redirect/slug history; no-trailing-slash |
| User photo privacy | P1/P4/P5 | All | Browser-local by default; explicit consent before any server upload or gallery submission |
| Consent-aware analytics | Existing consent system, taxonomy in P1/P6 | P4/P5/P6 | Event names, payload allowlist, consent state, retention, no photo or free-text payload |
| Public/private content separation | P2/P3/P5 | P3–P7 | Public published-only reads; draft/moderation content private |
| Test fixtures and evidence | P1 onward | All | Synthetic image fixtures, synthetic users/data, repeatable CI and evidence links |

Do not create separate competing frame IDs in the editor, SEO CMS, embed widget, gallery and analytics. Every surface should resolve the same registry ID and version.

## 3. Phase-by-phase execution order

### P0 — Audit and plan
**Dependency:** repository access and current branch/PR state.  
**Output:** repository inventory, architecture/security findings, scope, dependency plan and acceptance gates.  
**Gate:** docs committed; audit assumptions verified; GitHub Actions green for the exact commit.  
**Current state:** audit and initial plan committed as `c3ec9fa`; the CI run was still in progress at the time of this roadmap. A Vercel quota failure is recorded separately and does not substitute for GitHub build/test results.

### P1 — Editor stabilization and canonical frame registry
**Depends on:** P0 green.  
**Implementation status (2026-12-03):** In progress. The 18-frame code registry is now consumed by the editor, category-card identity/title/CTA resolution and static frame-detail identity fields. Upload decode validation (12,000 px per side / 40 MP) and export URL cleanup are in place. The editor now exposes keyboard-operable photo-position nudge controls alongside pointer dragging and zoom. The CMS-backed detail route is forced to render dynamically so published/unpublished content is not trapped in a generated static page. Source-contract tests cover these contracts. An isolated Playwright acceptance suite is now wired into the CI browser job. It creates synthetic photos, exercises keyboard and pointer/touch repositioning plus zoom, inspects downloaded PNG/JPEG bytes with Sharp for all four output dimensions, runs axe-core on the editor, and checks category/detail breadcrumb parity. The suite has not yet completed on the current branch head; therefore these behaviors are not yet recorded as browser-verified. Initial CI execution exposed a malformed assertion in the browser QA script and a false-positive source-contract assertion (`FRAME_CATEGORIES.map` matched the legacy-name substring); both test-harness issues have been corrected in commits `fb864fc` and `de923dc`. The source-contract false positive was corrected in `de923dc`. A later full quality run then exposed an unrelated stale sitemap smoke assertion that still expected `generateStaticParams` after the CMS detail route had correctly moved to `force-dynamic`; the smoke assertion was aligned with dynamic publish/unpublish freshness in `b75bb31`. The new assertion has not yet been executed by GitHub Actions, so neither the sitemap regression nor the browser suite is considered green. CMS detail breadcrumbs now use the same AGRIVA → Photo Frame Maker → current page hierarchy as the visible navigation. Dynamic rendering is configured, but live publish/unpublish freshness still requires a controlled CMS-backed integration test.

**Do in this order:**
1. Inventory all existing 18 frame IDs, visual outputs, category configs, detail slugs, deep links, optional fields, dimensions and analytics events.
2. Add one typed registry and automated validation for unique IDs/slugs and valid category/detail references. Preserve IDs, visual output and all existing links.
3. Change editor/category/detail consumers to read the registry; retain safe fallback behavior if server data is unavailable.
4. Fix detail route rendering/cache freshness and breadcrumb/JSON-LD parity. Do not introduce new CMS publishing behavior until its cache contract is tested.
5. Harden upload/decode/export: file type, byte size, decoded pixel budget, decode failure, memory/object URL cleanup, export lifecycle and user-visible errors.
6. Verify crop, zoom, reposition, optional text fields, format selection and every supported canvas size.
7. Add keyboard/screen-reader controls and mobile touch behavior.
8. Add Playwright tests with synthetic fixture images; assert actual downloaded Blob MIME and dimensions, not only source-code strings.
9. Update smoke scripts, editor help, known limitations and phase evidence.

**Exit gate:** current features/IDs remain compatible; desktop/mobile editor browser tests, typecheck, lint, regression scripts and production build pass. No P2 work starts until this is green.

### P2 — Template catalogue, artwork and admin CRUD
**Depends on:** P1 stable IDs and output contract.  
**Do in this order:**
1. Specify schema and lifecycle before writing migration: categories, templates, immutable IDs, versions, locale, assets, status, sort order, created/updated/published actors.
2. Review migration version against production migration history; write a new forward-only migration.
3. Design RLS, table grants, Storage bucket/object policies and API authorization together; test negative access cases.
4. Add admin APIs and UI using existing AGRIVA capability guards and audit conventions.
5. Implement draft/preview/review/approve/publish/unpublish/archive and version restore.
6. Add upload validation and safe asset paths; keep drafts private and published assets read-only/public as appropriate.
7. Seed the existing 18 templates with stable IDs; verify exact visual compatibility and fallback.
8. Add admin browser CRUD, public published-only read, RLS, Storage and migration tests.
9. Document migration reconciliation and rollback/restore approach.

**Exit gate:** all 18 existing frames still render; only authorized admins can mutate; drafts are inaccessible publicly; published templates resolve consistently; isolated Supabase and browser CRUD tests pass.

### P3 — SEO, CMS, category/detail and educational content
**Depends on:** P2 published registry and stable public frame IDs; can prepare editorial standards during P1/P2 without publishing.  
**Do in this order:**
1. Map search intent and audience to a page inventory; deduplicate overlapping farmer/plant/harvest/gardening/student/entrepreneur/nursery/smart-farming intents.
2. Define route and slug ownership from the frame registry; retain existing URLs and safe permanent redirects.
3. Extend existing reviewed SEO CMS only for page copy, FAQs, sources, metadata, OG artwork, author/reviewer and review dates. Do not store template artwork/versions in the SEO CMS.
4. Add editorial review gates and minimum useful content; pages without unique value remain draft/noindex.
5. Implement cache invalidation or dynamic rendering for publish/unpublish and edited canonical content.
6. Align visible breadcrumbs/FAQs with JSON-LD; validate canonical, robots, sitemap and internal links.
7. Create educational article series only with credible sources and human review; cite agronomic facts and label uncertainty. Do not invent author expertise or claim rankings/AI citations.
8. Add frame-specific social preview assets and content previews where editorially approved.
9. Test CMS workflow, public rendering, status transitions, indexability, sitemap, robots and redirects.

**Exit gate:** no draft/duplicate/thin page is indexable; visible UI/schema/canonical/sitemap agree; publish/unpublish freshness meets the documented SLA; all editorial and route tests pass.

### P4 — Sharing, social preview and embed
**Depends on:** P1 output stability, P2 published template read API, P3 canonical route and metadata contract.  
**Do in this order:**
1. Define a share payload containing only published frame ID/version, canonical URL and optional user-approved output.
2. Generate deterministic frame-specific OG/social preview assets; verify crawler responses.
3. Implement native file sharing where supported and honest URL/download fallbacks where not.
4. Create deep links to a selected published frame; reject unknown, draft or retired frames safely.
5. Build embeddable gallery/widget with explicit allowed origins, safe postMessage (if used), CSP-compatible loading, responsive sizing and accessible controls.
6. Provide copyable embed code and a standalone external test fixture.
7. Test desktop/mobile share paths, embed isolation, origin rejection, unpublished frames and fallback messaging.

**Exit gate:** previews and links are canonical; embed works outside AGRIVA without exposing private/admin endpoints; no UI claims an image was posted if only a URL was shared.

### P5 — Optional community gallery and moderation
**Depends on:** P2 private storage, identity/authorization, audit trail and image validation; P3 public route/consent content. P4 is not a hard dependency, though gallery cards may reuse its share component.  
**Do in this order:**
1. Decide whether this feature is in initial release; if yes, approve terms, consent, attribution, visibility, retention and deletion policy before coding.
2. Define private staging storage and submission lifecycle; never upload without explicit opt-in.
3. Implement authenticated submission, rate limits, abuse prevention, image metadata stripping and safe preview.
4. Implement moderation queue with approve/reject/request changes/report/remove and audit.
5. Expose approved submissions only through a public read API; never expose private object paths or draft records.
6. Add RLS/Storage negative tests, moderation browser tests, deletion/report tests and abuse checks.

**Exit gate:** no user upload becomes public without explicit consent and authorized moderation; private submissions cannot be enumerated; deletion and moderation actions are auditable.

### P6 — Analytics, Search Console/Bing and GEO measurement
**Depends on:** P1 event taxonomy, P2 stable IDs, P3 stable URLs, P4 share/embed events, P5 community events if included.  
**Do in this order:**
1. Define versioned event schema and strict allowlist. Exclude names, district/upazila, messages, image bytes, filenames and other user-entered content.
2. Test consent gating and verify events are absent before consent where required.
3. Add aggregated funnel reporting: visit → frame select → upload success → export → share; separate embed and community metrics.
4. Add protected admin dashboard using existing capabilities.
5. Connect Search Console/Bing only when owner-provided credentials and supported APIs are available; store secrets server-side with least privilege.
6. Distinguish observed search data, derived rates, unavailable data and AI visibility sampling. Never promise rank/citation outcomes.

**Exit gate:** privacy tests pass; dashboards reconcile with event fixtures; integrations degrade gracefully without credentials/rate limits.

### P7 — Integrated release verification
**Depends on:** all in-scope prior phases complete.  
**Do in this order:**
1. Clean install from lockfile; npm audit, lint, TypeScript, complete regression scripts and production build.
2. Replay migrations against isolated production-shaped Supabase; verify RLS, Storage, grants, auth and backup/restore.
3. Run Playwright end-to-end on desktop/mobile across editor, template CRUD, SEO publishing, share/embed and community (if included).
4. Run accessibility, performance, memory, image-size, security and abuse reviews.
5. Verify redirects, canonical, metadata, OG/Twitter, sitemap, robots, indexing status and public/private boundaries on a preview deployment.
6. Produce release notes, known limitations, migration evidence, deployment SHA and rollback runbook.
7. Obtain explicit release approval; deploy only after deployment capacity and access are available; run live smoke checks and rollback if needed.

**Exit gate:** every required check green, no unresolved critical/high security issue, no regression in existing AGRIVA journeys, preview verified, release approval recorded.

## 4. What can happen in parallel (and what cannot)

| Work | Can start early? | Must wait for |
|---|---|---|
| Event taxonomy draft | During P1 | Stable frame IDs for final payload schema |
| Editorial standards and keyword intent research | During P1/P2 | Registry/route contract before publishing |
| Admin UI wireframes | During P1 | P2 schema/capabilities before implementation |
| OG visual design | During P2 | P3 canonical route and final frame artwork |
| Embed prototype using fixtures | During P2 | P2 public read contract and P3 canonical rules before release |
| Community policy/legal copy | During P2 | No implementation/public upload before secure P2 foundation |
| Search Console/Bing integration | Credentials may be checked early | P3 URL inventory and P6 reporting model |
| Final release QA | No | All in-scope phases complete |

## 5. Global definition of done for every phase

Every phase must have:
- a separate, descriptive commit; never mix two phases in one implementation commit;
- updated documentation and a phase evidence record;
- unit/smoke tests for logic and integration tests for boundaries;
- Playwright tests for user-visible flows when applicable;
- lint, TypeScript and production build on the exact commit;
- relevant Supabase/RLS/Storage tests for data/security changes;
- GitHub Actions result tied to the exact commit SHA;
- explicit known limitations and external blockers;
- no unverified “completed” or “deployed” claims.

If a phase fails, fix and rerun that phase's gates before proceeding. A subsequent phase must not be used to hide or bypass a previous phase failure.

## 6. External blockers and release controls

- **Vercel deployment quota:** GitHub Actions can validate the app while Vercel preview is unavailable. Do not claim preview/live verification until an actual deployment URL is returned and tested. Resolve quota/account capacity or obtain an approved deployment route before P7 release.
- **Search Console/Bing access:** integration remains blocked until an authorized owner supplies access/credentials. Core editor and SEO pages must work without these integrations.
- **Community policy approval:** if terms, consent and deletion policy are not approved, keep Phase 5 out of release scope; do not quietly ship an unmoderated public gallery.
- **Production DB changes:** no production migration is applied as part of ordinary implementation. Validate in isolated Supabase, follow repository migration reconciliation and require release approval.
- **Original master prompt:** if additional requirements exist only in a prompt file that is not available in the repository or current conversation, reconcile that exact source before declaring scope final. This roadmap covers the requirements already surfaced in the project discussion and repository audit.

## 7. Immediate next action

1. Complete P1 inventory, compatibility checks and browser-level editor validation.
2. Fix any editor regressions and rerun the P1 acceptance gates.
3. Begin P2 only after the P1 exit gate is green.
