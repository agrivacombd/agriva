# AGRIVA Meta Pixel + Conversions API Implementation Plan

## Scope and safety
This work is development-only until explicitly approved. Do not deploy to production, change live Meta campaigns, create real orders, send SMS, or emit live Meta events without separate approval.

## Current verified baseline
- The Meta Pixel is mounted in the root layout and loads only after explicit marketing consent.
- Browser events include PageView, ViewContent, InitiateCheckout, and Lead.
- COD order creation emits Lead only after the checkout API returns a confirmed order ID; it does not emit Purchase.
- The checkout API creates COD orders and sends the existing order-confirmation SMS.
- No Meta Conversions API implementation or CAPI Edge Function was found in the repository/Supabase project during the read-only audit.
- The generic payment webhook is intentionally inert and must not be repurposed without provider-specific signature verification.
- COD collection data is not currently sufficient to prove actual collection for all delivered/completed orders.

## Target event model
| Business action | Meta event | Source | Rule |
|---|---|---|---|
| Product detail viewed | ViewContent | Browser Pixel | Marketing consent required |
| Checkout started | InitiateCheckout | Browser Pixel | Marketing consent required |
| COD order accepted/created | Lead | Browser + CAPI | Only after canonical order creation; same event_id |
| COD payment collected / order financially completed | Purchase | Server CAPI (and Pixel only when safely available) | Only after verified collection, never at order creation |
| Online payment success (future) | Purchase | Server CAPI | Only after provider signature + amount/currency/order verification |

## Deduplication contract
- Generate/use one immutable event ID per business event.
- Send identical event_name and event_id from browser Pixel and server CAPI for the same event.
- Use the canonical order ID as the Lead event ID only if one Lead represents one order.
- Use a distinct stable ID for Purchase (for example, an order-scoped purchase event ID) so Lead and Purchase are not accidentally deduplicated against each other.
- Persist event delivery state / retry metadata so retries cannot create new event IDs.
- Never send raw name, email, phone, postal address, or free-form address fields as custom event parameters.
- If customer matching fields are later used, normalize and SHA-256 hash them server-side, minimize fields, and require a documented consent/legal basis.

## Implementation phases
1. **Tracking foundation**: inspect consent storage and browser event call sites; make Pixel readiness and consent transitions deterministic; verify env var names and tests.
2. **Server CAPI transport**: add a server-only Meta CAPI client with strict env validation, timeouts, safe logging, bounded retries, and no secret exposure. Do not send events until feature-flagged and approved.
3. **Lead parity**: implemented a same-site marketing-consent cookie, feature-flagged server Lead calls for both COD checkout endpoints, and canonical order/checkout IDs matching the browser Pixel Lead. Cart replays reuse the same ID. Delivery stays off unless META_CAPI_ENABLED=true.
4. **Purchase source of truth**: identified `public.record_cod_collection(p_checkout_id, p_collected_amount, p_note)` as the authoritative COD collection RPC. It requires an authenticated admin, updates the checkout payment/collection state, and marks associated marketplace orders paid only when cumulative collected amount reaches or exceeds the checkout total. The Admin Orders action additionally requires `payments.reconcile`. `delivered`/`completed` status alone is not payment evidence. Important coverage gap: direct Buy Now checkout calls `finalize_marketplace_cod_order_safe` and creates marketplace orders without a `checkout_id`; the current collection ledger is checkout-scoped and cannot reconcile those orders. Production schema currently shows 38 COD marketplace orders: 15 without checkout IDs, 23 with checkout IDs; 0 marked paid. There are 15 COD checkouts and 0 fully/partially collected. Do not enable Purchase for any path until the direct-order reconciliation gap is addressed.
5. **Persistence and retries**: added a development migration for `public.meta_event_outbox` and `public.meta_marketing_consents`. The cart checkout route persists affirmative marketing consent against the canonical checkout. An `AFTER UPDATE` trigger on `marketplace_checkouts.payment_status` inserts a `Purchase` outbox row in the same transaction only when COD transitions to `paid`, collection status is `collected`/`over_collected`, and consent evidence exists. Event ID is stable (`purchase:<checkout UUID>`), unique per checkout, and payload contains only value, BDT, product IDs, and item count. Outbox rows are private to application roles; service_role is reserved for a future dispatcher. Direct Buy Now orders remain excluded because they have no checkout-linked collection ledger. The migration is source-only and has not been applied to production. A protected Next.js dispatcher endpoint and atomic claim/ack/retry RPCs are now in the development branch. Dispatch scheduling is not configured; direct-order collection ledger remains follow-up work.
6. **Automated QA**: static regression tests, unit tests for payload normalization/deduplication, mocked Graph API tests, and staging-only Meta Test Events verification.
7. **Release gate**: review CI, privacy, secrets, database migration/advisors, and preview QA. Production deployment and live event validation require explicit approval.

## Acceptance criteria
- Pixel continues to respect marketing consent and does not load before consent.
- Browser and server copies of a single Lead use the same event_name and event_id.
- Server Lead requires the same-site marketing consent cookie and META_CAPI_ENABLED=true.
- Duplicate checkout retries do not create duplicate server Lead events.
- No Purchase is sent for order creation, pending payment, cancellation, or unverified collection.
- Purchase is emitted once only after authoritative payment collection / verified payment success.
- Direct Buy Now COD cannot be treated as paid until a checkout-linked or order-linked collection ledger is implemented.
- Partial and over-collection states must be handled explicitly; Purchase value must reflect the canonical order/checkout amount, not an arbitrary collection installment.
- CAPI credentials remain server-only; no PII appears in logs or custom event parameters.
- All tests pass without creating production orders or sending live Meta events.
