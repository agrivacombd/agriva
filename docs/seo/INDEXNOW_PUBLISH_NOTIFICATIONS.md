# IndexNow publication notifications

AGRIVA submits canonical public URLs to the IndexNow endpoint after relevant admin publication, activation, update, restoration or removal workflows.

## Scope

- Published CMS articles.
- Active Marketplace products and relevant slug changes.
- Active Plant Market products, including moderation and SEO updates.
- Published, indexable SEO landing pages.

## Safety and reliability

- The helper accepts only HTTPS URLs whose origin is exactly `https://agriva.com.bd`.
- Duplicate URLs are removed and each request is capped at 10,000 URLs.
- The public verification key is served from the matching file under `/public`; it is not an authentication secret.
- The request has a short timeout. Notification failure is logged and does not roll back a successful publication or product update.
- Private, draft, rejected and non-indexable content must not be submitted.

## Limits

IndexNow is a crawl notification protocol for participating search engines. A successful submission does not guarantee crawling, indexing, ranking, or inclusion in Google Search. AGRIVA's sitemap, canonical URLs, robots rules and Search Console monitoring remain necessary.

## Regression coverage

Run `npm run test:indexnow` to verify the key file, URL restrictions and publication hooks. CI runs this test in the Quality job.

Release check: verify the key file returns the exact configured key over HTTPS and confirm the public page is still present in the sitemap. IndexNow submission is only a notification, not an indexing guarantee.
