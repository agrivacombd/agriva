# AGRIVA Meta Pixel + Conversions API Implementation

## Scope and safety
This implementation remains development-only until explicitly approved. Do not merge, deploy to production, change live Meta campaigns, create real orders, send SMS, apply production migrations, or emit live Meta events without separate approval.

## Verified implementation status
- Browser Pixel is consent-gated; PageView and commerce events are emitted only when marketing consent is allowed.
- Both COD checkout routes emit a server-side Lead only after canonical order/checkout creation, gated by the same-site marketing-consent cookie and `META_CAPI_ENABLED=true`.
- Browser and server Lead use the same stable event ID for deduplication.
- Purchase is not tied to order creation or delivery status. It is enqueued only after authoritative COD collection reaches the full order/checkout amount and persisted marketing consent exists.
- Checkout COD and direct Buy Now COD have separate collection ledgers / reconciliation paths.
- Purchase outbox dispatch is protected by a bearer secret, service-role access, leases, bounded retries, and stable event IDs.
- The GitHub Actions scheduler is opt-in and disabled unless `META_OUTBOX_SCHEDULER_ENABLED=true`. It targets the production dispatcher URL if enabled; do not enable it before an approved release.
- CAPI transport is server-only and covered by mocked-fetch unit tests. CI does not contact Meta. The event source URL can be set with server-only `META_CAPI_EVENT_SOURCE_URL` for staging; it must be HTTPS and contain no credentials, query, or fragment. If unset, it defaults to the production canonical origin.
- The three Meta-related SQL migrations are in the draft branch and have been validated on isolated local Supabase in CI. They have not been applied to production.
- No live Meta events, test orders, SMS, campaign edits, or production deployments have been performed in this workstream.

## Target event model
| Business action | Meta event | Source | Rule |
|---|---|---|---|
| Product detail viewed | ViewContent | Browser Pixel | Marketing consent required |
| Checkout started | InitiateCheckout | Browser Pixel | Marketing consent required |
| COD order accepted/created | Lead | Browser + CAPI | Only after canonical order creation; same event_id |
| COD payment collected / order financially completed | Purchase | Server CAPI | Only after verified full collection; never at order creation |
| Online payment success (future) | Purchase | Server CAPI | Only after provider signature + amount/currency/order verification |

## Deduplication and privacy
- One immutable event ID per business event; browser/server copies of the same Lead share event_name and event_id.
- Purchase uses a distinct stable ID from Lead.
- Retry delivery reuses the original event ID.
- Do not send raw name, email, phone, postal address, or free-form address as custom event parameters.
- Current payloads contain only event metadata and limited commerce custom_data (value, BDT, product IDs, item count).
- Any future customer matching fields require a separate privacy/legal review, consent basis, normalization, and server-side SHA-256 hashing.

## Implementation milestones
1. **Pixel and consent foundation** — deterministic consent transitions, readiness, PageView gating, and regression coverage.
2. **Server CAPI transport** — server-only client, strict environment validation, timeout, bounded retry, safe result handling.
3. **Lead parity** — consent cookie and server Lead for both COD checkout paths, using canonical IDs.
4. **Purchase source of truth** — checkout and direct-order COD collection ledgers; admin reconciliation permission required; delivery/completion status alone is not payment evidence.
5. **Outbox and dispatcher** — transactional Purchase outbox, atomic claim/ack/retry RPCs, protected dispatcher endpoint, stable IDs.
6. **Automated QA** — static regression, mocked CAPI transport tests, isolated local Supabase migration validation, TypeScript check, and production build.
7. **Opt-in scheduler** — GitHub Actions workflow exists but is disabled by default. It must remain disabled until production configuration, migrations, and release approvals are complete.
8. **Staging verification** — follow `docs/meta-capi-staging-test-events-runbook.md`; use `META_CAPI_EVENT_SOURCE_URL` for the preview origin and Meta Test Events only. No staging order or dispatch is performed without separate approval.
9. **Release gate** — review privacy, secrets, migration plan, preview QA, and explicit production authorization.

## Acceptance criteria
- Pixel does not load or emit marketing events before marketing consent.
- Browser and server copies of a single Lead use the same event_name and event_id.
- Server Lead requires consent and `META_CAPI_ENABLED=true`.
- Checkout retries do not create duplicate Lead events.
- No Purchase is emitted for order creation, pending payment, cancellation, or unverified collection.
- Purchase is enqueued once only after authoritative full collection / verified payment success.
- Direct Buy Now COD requires its order-scoped collection ledger to prove full collection.
- Partial and over-collection states are explicit; Purchase value reflects the canonical order amount.
- CAPI credentials remain server-only; no PII appears in logs or custom event parameters.
- CI and isolated database validation pass without production orders or live Meta requests.
