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
4. **Purchase source of truth**: identified `public.record_cod_collection(p_checkout_id, p_collected_amount, p_note)` as the authoritative COD collection RPC. It requires an authenticated admin, updates the checkout payment/collection state, and marks associated marketplace orders paid only when cumulative collected amount reaches or exceeds the checkout total. The Admin Orders action additionally requires `payments.reconcile`. `delivered`/`completed` status alone is not payment evidence. Direct Buy Now checkout calls `finalize_marketplace_cod_order_safe` and creates marketplace orders without a `checkout_id`. A separate order-scoped collection ledger and `record_cod_order_collection` RPC have now been added in a development-only migration. The Admin Orders page exposes the matching reconciliation form under the existing `payments.reconcile` permission gate. Direct-order Purchase eligibility additionally requires the recorded cumulative collection to meet/exceed the order total.
5. **Persistence and retries**: added a development migration for `public.meta_event_outbox` and `public.meta_marketing_consents`. The cart checkout route persists affirmative marketing consent against the canonical checkout. Direct Buy Now checkout persists consent against the canonical order. An `AFTER UPDATE` trigger on `marketplace_checkouts.payment_status` inserts a `Purchase` outbox row only when COD transitions to `paid`, collection status is `collected`/`over_collected`, and consent evidence exists. A separate `AFTER UPDATE` trigger on direct COD `marketplace_orders.payment_status` inserts a `Purchase` outbox row only when the order has no checkout ID, COD transitions to `paid`, consent evidence exists, and the order-scoped collection ledger proves cumulative collection at or above the order total. Event ID is stable (`purchase:<checkout UUID>`), unique per checkout, and payload contains only value, BDT, product IDs, and item count. Outbox rows are private to application roles; service_role is reserved for a future dispatcher. The outbox supports both checkout and order aggregate types. Direct-order ledger and consent tables are private; only admins can read the collection ledger, and service_role owns dispatch access. The migrations are source-only and have not been applied to production. A protected Next.js dispatcher endpoint and atomic claim/ack/retry RPCs are in the development branch. An opt-in GitHub Actions scheduler is defined in the development branch; it is disabled unless the repository variable is explicitly enabled.
6. **CAPI transport tests**: extracted the pure payload/HTTP transport into `lib/meta-capi-core.mjs`, kept the public caller in a `server-only` wrapper, and added mocked-fetch unit tests for consent, payload validation, server configuration, Test Event code, stable-ID retries, and non-retryable client errors. CI runs these tests without contacting Meta.\n7. **Dispatch scheduling**: added `.github/workflows/meta-outbox-dispatch.yml` as a free-compatible GitHub Actions scheduler for this public repository. It runs every 10 minutes only after the repository variable `META_OUTBOX_SCHEDULER_ENABLED=true`; otherwise it exits without making a network request. When enabled, it requires the GitHub Actions secret `META_OUTBOX_CRON_SECRET` and calls the protected production dispatcher endpoint. The matching `META_OUTBOX_CRON_SECRET` must also be configured as a server-only Vercel environment variable. Keep the scheduler variable disabled until the migrations are reviewed/applied, the Vercel endpoint and CAPI server variables are configured, and explicit release approval is given. Adding this workflow to the draft branch does not activate the schedule on the default branch.\n8. **Automated QA**: static regression tests, unit tests for payload normalization/deduplication, mocked Graph API tests, and staging-only Meta Test Events verification.
9. **Release gate**: review CI, privacy, secrets, database migration/advisors, and preview QA. Production deployment and live event validation require explicit approval.

## Acceptance criteria
- Pixel continues to respect marketing consent and does not load before consent.
- Browser and server copies of a single Lead use the same event_name and event_id.
- Server Lead requires the same-site marketing consent cookie and META_CAPI_ENABLED=true.
- Duplicate checkout retries do not create duplicate server Lead events.
- No Purchase is sent for order creation, pending payment, cancellation, or unverified collection.
- Purchase is emitted once only after authoritative payment collection / verified payment success.
- Direct Buy Now COD cannot be treated as paid until the order-scoped collection ledger proves full collection.
- Partial and over-collection states must be handled explicitly; Purchase value must reflect the canonical order/checkout amount, not an arbitrary collection installment.
- CAPI credentials remain server-only; no PII appears in logs or custom event parameters.
- All tests pass without creating production orders or sending live Meta events.
