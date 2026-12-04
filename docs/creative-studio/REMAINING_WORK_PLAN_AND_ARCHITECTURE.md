# AGRIVA Creative Studio — Remaining Work Plan & Target Architecture

**Status:** Phase 1 stabilization and acceptance — browser fixes committed, latest candidate awaiting CI validation  
**Branch:** `feature/agriva-creative-studio`  
**PR:** #492  
**Scope:** Complete the existing Photo Frame Maker safely. This document does not authorize production deployment, production database changes, or Phase 2 implementation.

## 1. Goals and non-goals

### Goals
- Make the existing 18-frame Photo Frame Maker reliable on desktop and mobile.
- Prove uploads, editing interactions, and PNG/JPG exports with real browser tests.
- Verify accessibility, SEO/CMS behavior, and existing AGRIVA regression safety.
- Produce reproducible CI evidence and a clear release decision.

### Explicit non-goals for this phase
- No Admin frame CRUD or new template-management backend.
- No community gallery, public submissions, embed platform, or analytics dashboard.
- No new authentication system, role model, or parallel permissions.
- No production schema/data mutation or production deployment without separate approval.

## 2. Current known state and evidence

Previously reported implementation includes a typed registry for 18 frames, editor/category/detail registry integration, upload dimension/pixel-budget validation, export URL cleanup, keyboard reposition controls, dynamic CMS detail rendering, and a browser QA script wired into CI.

The latest completed full workflow run inspected for commit `b2444f8361718f191057a6d6b36effb6218e2ab1` had **quality = success** (including lint, TypeScript, registry/accessibility contract tests, and production build), **seller verification E2E = success**, and **Local Supabase integration = failure** because its Photo Frame Maker browser acceptance step failed. The browser suite reported a serious `color-contrast` violation on desktop and a mobile click timeout for the `Move photo right` control; the two breadcrumb/JSON-LD checks passed. The desktop test progressed to the accessibility scan after the export assertions; the mobile test failed before reaching export checks.

Follow-up commits: `32899c35eaecd11dc566cf0aa201b9064b78436f` adds detailed axe node diagnostics and scroll-centering before the mobile move-control click; `b41b1e1fcbd33d32edc06f1c85c9a83d641fbff2` changes the frame-card preview title to white for contrast and raises the move-control group above adjacent content with a mobile scroll margin. **No Actions run is currently recorded for these follow-up commits**, so these changes are not validated yet. Commit `4449a1b01358780aa12d6bade52be7336da52365` adds `workflow_dispatch`, and `8ef1fc498f56347678e320ccb3f728df9f5b2884` adds the feature branch to push-triggered CI. A normal maintainer-originated push can now start validation; manual dispatch becomes available once this workflow definition is present on the default branch. The latest observed Vercel status also reports a deployment rate limit; this is separate from the GitHub Actions quality result.

Do not infer browser behavior or release readiness from source-contract tests alone.

## 3. Target architecture

Keep the current Next.js application architecture and existing AGRIVA conventions. Do not introduce a new service or state layer unless a verified defect requires it.

```text
Public Photo Frame Maker routes
  ├─ Category / listing pages
  │    └─ Typed frame registry (single source of frame identity/metadata)
  ├─ Frame detail pages
  │    ├─ CMS content + published-state rules
  │    ├─ Canonical / breadcrumb / frame structured data
  │    └─ Link into editor
  └─ Editor client
       ├─ Upload boundary
       │    ├─ File type and decode validation
       │    ├─ Dimension / pixel budget guard
       │    └─ Safe object-URL lifecycle
       ├─ Editing state
       │    ├─ Selected frame from registry
       │    ├─ Image position / zoom
       │    └─ Pointer, touch, keyboard input adapters
       ├─ Renderer
       │    └─ Canvas composition
       └─ Export boundary
            ├─ PNG / JPG encoding
            ├─ Preset output dimensions
            └─ Download + resource cleanup

Quality gates
  ├─ Static contract/regression tests
  ├─ Playwright desktop + mobile browser acceptance
  ├─ Sharp output-file verification
  ├─ axe-core accessibility scan
  ├─ Existing repository CI regression suite
  └─ Production build
```

### Architectural rules

1. **Frame registry is the single source of truth.** IDs, category membership, titles, and editor selection must resolve through the typed registry. Avoid parallel hard-coded catalogues.
2. **Keep rendering client-side.** Browser-only image decoding, canvas editing, pointer/touch handling, and file downloads remain inside the client editor boundary.
3. **Validate at the upload boundary.** Reject unsupported files and excessive dimensions/pixel counts before expensive canvas work. Never trust file extensions alone.
4. **Own object URLs explicitly.** Revoke URLs when replaced, removed, or when the editor unmounts. Avoid revoking a URL while an active image still depends on it.
5. **Keep export deterministic.** Each preset must map to a documented width, height, and aspect ratio. Verify the downloaded bytes, not only the UI label.
6. **Keep CMS publication server-authoritative.** Public pages must respect published state. Dynamic rendering is not a substitute for verifying cache freshness after publish/unpublish.
7. **Preserve AGRIVA security boundaries.** Reuse current Admin auth/capability checks and existing RLS/storage rules if later needed. No service-role secrets in client code.
8. **No unrelated marketplace changes.** Checkout, COD/payment, order, inventory, seller, and Admin workflows remain regression-protected.

## 4. Execution plan — dependency ordered

### Workstream A — Re-establish a trustworthy CI baseline
- Confirm the branch head and PR head SHA.
- Inspect why the previous run was cancelled; distinguish user cancellation, concurrency cancellation, and workflow failure.
- Start a fresh run on the latest branch head through the repository's normal PR/push trigger. Do not create an empty commit just to trigger CI.
- Capture run URL, exact commit SHA, job conclusions, and skipped/cancelled steps.

**Exit:** A non-cancelled run reaches all intended jobs, or the external trigger/runner blocker is documented precisely.

### Workstream B — Complete editor browser acceptance
Run the existing `scripts/browser-qa-creative-studio.mjs` against a built local app and isolated test environment.

Desktop:
- Open the editor route and upload a generated synthetic image fixture.
- Confirm preview and selected frame render.
- Verify keyboard nudge and zoom changes are reflected in the canvas.
- Verify mouse drag updates image position.
- Verify no uncaught page errors.

Mobile:
- Use a real mobile viewport and touch input (Playwright device emulation/CDP as already wired).
- Verify touch drag works without accidental page-scroll interference.
- Verify controls fit, remain reachable, and do not overlap or clip.

If selectors or gestures are brittle, fix the test to reflect accessible user-facing behavior; do not weaken assertions merely to get green.

**Exit:** Desktop and mobile scenarios pass reproducibly, with screenshots/logs retained as CI artifacts.

### Workstream C — Prove export correctness
For each supported output preset:
- Export PNG and JPG.
- Read downloaded file bytes using Sharp.
- Assert actual encoded format, width, height, and non-zero file size.
- Check output dimensions against the preset contract.
- Confirm export works after upload and after reposition/zoom.
- Verify temporary URLs/resources are cleaned up.

**Exit:** Every format × preset combination passes. Any unsupported browser/format behavior is explicitly documented rather than silently skipped.

### Workstream D — Accessibility and responsive quality
- Run axe-core WCAG 2.1 A/AA on the editor and relevant category/detail pages.
- Fix critical/serious violations; review moderate findings and document accepted exceptions.
- Check labels, keyboard focus, visible focus, button names, contrast, canvas instructions/alternative context, and mobile touch target usability.
- Re-run browser acceptance after fixes.

**Exit:** No critical/serious axe violations in the tested surfaces; manual keyboard/mobile checks pass.

### Workstream E — CMS and SEO integration
Using isolated test data/environment only:
- Verify a published frame detail page renders correct title, category, content, canonical URL, breadcrumb, and structured data.
- Verify an unpublished/draft page is not publicly indexable/accessible according to current product rules.
- Publish then unpublish (or update publication state) and verify public response freshness; account for Next.js cache/revalidation behavior.
- Verify category links and frame detail links resolve to the intended registry frame.
- Verify sitemap includes only eligible published routes and robots/canonical behavior remains correct.

**Exit:** Publish/unpublish freshness and public indexability are proven in an isolated integration test. If the repository lacks a safe fixture or CMS API harness, document the exact blocker and do not claim this gate passed.

### Workstream F — Full repository regression and build
- Run locked install, dependency/security checks, lint, TypeScript, Creative Studio tests, all relevant repository regression scripts, isolated Supabase integration, browser acceptance, and production build.
- Confirm unrelated seller verification E2E and Supabase jobs are not mistaken for Creative Studio browser acceptance.
- Review final diff for scope creep, secrets, generated artifacts, and unrelated business logic changes.

**Exit:** Required jobs are green on the same final commit SHA. No cancelled or skipped required acceptance step.

### Workstream G — Release review
- Review all evidence against the acceptance checklist.
- Confirm rollback/revert path and deployment owner.
- Ask for explicit release approval before production deployment or production data/schema changes.
- Keep Phase 2 blocked until Phase 1 exit criteria are met.

## 5. Acceptance checklist

- [ ] All 18 existing frame IDs remain valid and selectable.
- [ ] Category and detail pages resolve frame metadata through the registry.
- [ ] Upload validation handles unsupported/corrupt/oversized files safely.
- [ ] Object URL lifecycle is clean on replacement and unmount.
- [ ] Desktop mouse drag, keyboard reposition, and zoom work.
- [ ] Mobile touch drag and responsive controls work (previous run timed out clicking Move photo right; scroll/layering adjustments committed, awaiting rerun).
- [ ] PNG and JPG export pass for every output preset.
- [ ] Downloaded bytes have expected real format and dimensions.
- [ ] No uncaught browser page errors in acceptance flows.
- [ ] No critical/serious axe violations on tested surfaces (desktop previously found one color-contrast violation; white preview-title fix committed, awaiting rerun).
- [ ] CMS published/unpublished state and cache freshness are verified.
- [ ] Canonical, sitemap, breadcrumb, and structured data are consistent.
- [ ] Lint, TypeScript, repository regressions, isolated integration, browser QA, and production build pass on one SHA.
- [ ] No production deployment or database mutation occurred without approval.

## 6. CI design recommendations

- Keep fast static checks in the quality job: lint, TypeScript, registry contract, and existing source regressions.
- Run browser acceptance only after a successful production build and local server startup.
- Run Creative Studio browser QA in an isolated job/environment; do not couple it to production credentials or live data.
- Install browser tooling reproducibly (pinned Playwright/axe versions or lockfile-managed dev dependencies); avoid unpinned ephemeral dependencies where practical.
- Upload Playwright screenshots, traces, downloaded-file evidence, axe results, and server logs on failure and success where useful.
- Use explicit job dependencies so a failed fast check prevents expensive browser jobs, while unrelated integration jobs remain independently diagnosable.
- Avoid cancellation ambiguity: inspect concurrency groups and workflow cancellation settings; report cancelled jobs as inconclusive, never as pass.

## 7. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Browser suite passes selectors but misses real UX | Assert user-visible outcomes and inspect screenshots/traces |
| Mobile drag conflicts with page scrolling | Test touch behavior at mobile viewport and adjust gesture handling intentionally |
| Export UI says PNG/JPG but bytes differ | Inspect downloaded bytes with Sharp |
| Dynamic CMS page still serves stale publication state | Integration test publish/unpublish against isolated app and CMS data |
| Accessibility scan misses canvas usability | Add manual keyboard/focus checks and meaningful canvas instructions |
| CI cancellation masks unfinished work | Require non-cancelled final run and record exact SHA |
| Existing AGRIVA flows regress | Keep full repository regression and isolated integration jobs |
| Accidental production side effects | Use synthetic fixtures and isolated services; require explicit approval for production actions |

## 8. Phase 2 boundary (not started)

Only after Phase 1 is accepted, design a small Admin frame catalogue using existing AGRIVA Admin authorization and existing database/storage conventions. Phase 2 must separately specify schema, RLS/grants, storage constraints, audit trail, validation, migration/rollback, and integration tests before any production migration. No parallel auth or public write path.

## 9. Working rule

Track every task as **Not started / In progress / Blocked / Passed** with evidence and commit SHA. A test is **Passed** only when its command/job completed successfully on the current candidate SHA. Cancelled, skipped, locally unrun, or source-inspected checks are not passed.
