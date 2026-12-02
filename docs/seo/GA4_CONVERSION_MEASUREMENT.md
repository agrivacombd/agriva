# AGRIVA GA4 conversion measurement

## Event contract

- `purchase` is emitted only after the checkout API confirms a saved order.
- Marketplace cart checkout uses the server-returned subtotal as item value and reports shipping separately.
- Direct COD checkout separates the returned delivery fee from the confirmed order total.
- Plant Market checkout calculates item value from the selected cart rows and emits only for a newly completed checkout.
- Cart and Plant Market idempotent replays do not emit a second purchase event.
- Events include the server-confirmed transaction ID and product-level item data; they never include customer names, phone numbers, email addresses, delivery addresses or free-text form fields.
- All GA4 events remain gated by the visitor's analytics consent.

## Page-view scope

The admin route family is excluded from GA4 page_view events so staff activity does not inflate public acquisition and content reporting. Customer-facing product, cart and checkout routes remain available for funnel measurement. This does not replace an IP-based internal-traffic filter for staff browsing other public routes.

## Measurement baseline

For 2026-08-28 to 2026-11-28, connected GA4 reported 59 organic sessions, 27 active users, 41 engaged sessions, zero key events and zero transactions. GA4 had three configured key events: `close_convert_lead`, `qualify_lead` and `purchase`. No matching application event call sites for the first two were found in the repository review; their business lifecycle definitions need confirmation before implementation or removal from the GA4 key-event list.

## Release verification

After a reviewed release, run a consented test checkout in a non-production environment and verify the `purchase` event, transaction ID, item value and currency in GA4 DebugView. Then verify the first real orders in GA4 after sufficient processing time. Do not create test orders or change Production data solely to validate analytics.

The static regression test is part of the existing analytics-instrumentation CI step. It checks that order confirmation is server-backed, replay-safe and still subject to analytics consent.

The COD Meta conversion regression test was aligned to the normalized server-confirmed order ID used by the checkout page. This preserves the existing Meta purchase guard while GA4 adds its own replay-safe event.
