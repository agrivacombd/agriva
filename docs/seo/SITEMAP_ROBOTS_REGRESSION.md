# Sitemap and robots regression coverage

The `smoke-sitemap-robots-seo.mjs` check is a static contract guard for the dynamic sitemap and robots route configuration. It is intentionally run in CI without contacting production services or mutating CMS records.

The check verifies:
- public route allowlisting and private route disallowlisting;
- published, active, approved and non-deleted filters for dynamic sitemap sections;
- pagination and graceful handling of optional sitemap sections;
- canonical article URLs and matching Article/BreadcrumbList structured data.

A passing smoke check does not prove that every production URL is reachable or indexed by search engines. Runtime URL sampling and Search Console inspection remain separate release checks.

## Release-time verification

After a reviewed release, sample canonical URLs from each public sitemap section and confirm HTTP status, canonical target, index directive and sitemap membership. Check Search Console indexing for private routes and representative published content. This static regression test does not replace those live checks.

Coverage note: the static test checks route contracts and sitemap query filters. It does not crawl every generated URL or prove Google has indexed the result. Keep the runtime sampling and Search Console release checks in the checklist above.
