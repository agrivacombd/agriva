# CMS revision import runbook — existing published articles

**Current state:** Three full-copy editorial drafts and this manifest are prepared. Nothing has been imported into CMS.

## Record matching (read-only verified)
| Topic | Existing CMS row | Current status | Slug |
|---|---|---|---|
| Rice | `84530dfc-403c-43fe-8471-151f72bcab5d` | published | `dhan-chash-poddhoti` |
| Tomato | `c1c8aa2b-2f84-4b59-82d6-f24b79f7bcd3` | published | `tomato-cultivation-guide-bangladesh` |
| Coriander leaf | `f929fb6e-345b-4d56-bfd3-2e2f9118a2b0` | published | `coriander-leaf-cultivation-bangladesh` |

The associated Search Opportunities are not all in the same status. This does not authorize creating duplicate drafts.

## Safe import sequence (requires separate approval)
1. Confirm a named agricultural reviewer has checked the crop-specific numeric guidance and source citations.
2. In AGRIVA Admin → SEO Content Drafts, open the existing published row by its slug.
3. Use the existing workflow's **Review** transition to return the published record to Review. This preserves the published article version while beginning a revision cycle.
4. Replace the title, metadata, and body with the matching `drafts/*_FULL_DRAFT.md` content. Preserve the existing slug and canonical URL.
5. Save; confirm the workflow moves the edited record to the expected review state and inspect revision history.
6. Compare the visible FAQ copy with FAQPage JSON-LD output, and verify every internal link and source URL.
7. Keep the item in Review until a real reviewer approves it. Publication is a separate action and requires explicit approval.

## Do not
- Insert a second article with the same slug.
- Run `create_content_draft_from_opportunity` for these existing published articles.
- Directly update the production database using SQL.
- Publish, deploy, or change canonical URLs as part of this preparation task.

The CMS workflow transition and content replacement are production database writes. They have intentionally not been performed.
