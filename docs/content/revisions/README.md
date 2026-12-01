# AGRIVA CMS crop article revision packets

**Status:** Draft editorial work only. No CMS writes, publication, or production DB mutation.

Read-only inspection confirmed these existing published CMS records:
- Rice: dhan-chash-poddhoti
- Tomato: tomato-cultivation-guide-bangladesh
- Coriander leaf: coriander-leaf-cultivation-bangladesh

These packets preserve the existing URLs and recommend targeted improvements rather than doorway pages. The rice packet is distinct from PR #475, which updates the Learn rice lesson, not this CMS article.

## Packets
- Rice: RICE_CULTIVATION_CMS_REVISION.md
- Tomato: TOMATO_CULTIVATION_CMS_REVISION.md
- Coriander leaf: CORIANDER_LEAF_CMS_REVISION.md

## Full article copy drafts (not yet imported into CMS)
- Rice: drafts/RICE_CULTIVATION_FULL_DRAFT.md
- Tomato: drafts/TOMATO_CULTIVATION_FULL_DRAFT.md
- Coriander leaf: drafts/CORIANDER_LEAF_FULL_DRAFT.md

Each copy includes proposed metadata, answer-first introduction, practical cultivation sections, FAQs, internal links and source references. Numeric advice is limited or caveated where one universal rate/date would be unsafe. These are editorial drafts, not expert-approved agronomic prescriptions.

## CMS import preparation
- Manifest: `cms-import-manifest.json`
- Safe admin workflow: `CMS_IMPORT_RUNBOOK.md`

Read-only production inspection found that all three target CMS records already exist with `published` status and unique article slugs. The runbook therefore describes revising those existing records through the Review workflow, not creating duplicate articles. Import requires explicit approval because it writes to the production CMS database.

## Before publication
1. Re-check all numeric facts against primary sources.
2. Create a new CMS Draft/revision; retain the published version.
3. Ensure visible FAQs and FAQ structured data match exactly.
4. Verify links, canonical URL, metadata, author/reviewer disclosure and image rights.
5. Obtain agricultural subject-matter review for crop-critical advice.
6. Publish only after explicit approval.

No SQL writes were made and no published CMS records were changed.
