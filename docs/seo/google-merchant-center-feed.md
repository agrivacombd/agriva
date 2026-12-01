# Google Merchant Center feed

AGRIVA exposes a public RSS 2.0 product feed at:

`https://agriva.com.bd/api/feeds/google-merchant.xml`

The feed is generated from the public Marketplace catalogue. It includes only products that are active, assigned to the Marketplace channel, not soft-deleted, and have a valid slug, positive BDT price, non-negative integer stock, non-empty description, and an HTTPS product image.

## Feed behavior

- Required Google product attributes: id, title, description, link, image_link, availability, price, condition.
- Currency is BDT; condition is new.
- Availability is derived from the current stock count.
- Brand and product_type are included only when the product record supplies them.
- XML values are escaped and malformed/non-HTTPS image URLs are ignored.
- Products without the required data are omitted rather than publishing guessed values.
- Feed responses are cached for 15 minutes and may be served stale for up to one hour while revalidating.
- The endpoint uses the public Supabase URL and anon key; it does not expose service-role credentials.

## Merchant Center setup (manual)

After the code is merged and deployed, first confirm that the AGRIVA Merchant Center account can target Bangladesh and which marketing methods are enabled for that account. Google’s published country lists distinguish general product-data syncing from free-listing availability; do not assume that a Bangladesh-targeted feed automatically qualifies for free listings. If the account permits a Bangladesh data source, add the feed URL as a scheduled fetch, verify and claim the website domain, configure accurate shipping and returns policies, and review diagnostics before enabling any eligible destination.

Do not submit products until prices, stock, images, landing pages, shipping policies, and business information are accurate. This feed does not invent shipping charges or delivery promises. Merchant Center account configuration and approval are separate from the code deployment.

## Limitations

- This feed covers Marketplace products only; Plant Market products are not included.
- It does not set Google product taxonomy, GTIN, MPN, or shipping attributes because those values must be confirmed from authoritative product/business data.
- A feed URL does not guarantee free listings, ranking, or product approval. Bangladesh-specific destination eligibility must be confirmed in the actual Merchant Center account before describing this as a free-listing channel.
