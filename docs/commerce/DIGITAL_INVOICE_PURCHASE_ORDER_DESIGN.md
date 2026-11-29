# AGRIVA Digital Invoice & Purchase Order — Design and Release Plan

## Status
Architecture/design proposal only. This document does not create database objects, alter existing orders, issue documents, or change hosted Supabase/Vercel resources. Implementation is intended for the Unified Marketplace in reviewed stages. Production remains blocked until verified backup-and-restore succeeds.

## Product behavior

### Supported order sources
- Custom / Bulk RFQ orders, including multi-item requests where individual items may be awarded to different wholesalers.
- Regular Marketplace orders, using the existing order and seller-organization ownership snapshot.
- Every document must reference its source order and exact persisted buyer/seller participants. Never infer or backfill missing legacy ownership.

### Custom-order finalization
1. Buyer submits a Custom Order request. This is a request, not a confirmed purchase and does not create a final invoice.
2. Wholesalers submit quotations. For multi-item RFQs, each item can have its own quote/award and seller.
3. Existing quote selection/award continues. Selecting a quote alone is not final Buyer acceptance or payment.
4. Seller/authorized operator provides final terms: line-item quantities, unit prices, shipping, fees, discount, delivery terms and validity.
5. Buyer explicitly accepts the final summary. Record actor, timestamp, exact version/hash and accepted amount. Replays must be idempotent.
6. Only after acceptance may AGRIVA issue the Purchase Order and Seller Invoice. Preserve any existing admin/seller confirmation gate; do not bypass it.
7. Material changes to price, quantity, shipping, fees, discount or delivery terms before acceptance require a new summary version and fresh acceptance.

### Regular Marketplace orders
- Reuse the same document engine and PDF renderer.
- Create documents only from persisted, valid order snapshots, never browser-submitted totals.
- Preserve existing checkout/payment and seller-organization authorization.
- Historical orders are read-only unless a safe, auditable source snapshot can be reconstructed. Never guess seller ownership or prices.

## Document types and lifecycle
- Purchase Order (PO): buyer-issued confirmation of accepted order terms.
- Invoice (INV): seller-issued request for payment against accepted terms.
- Credit Note (CN): seller-issued adjustment referencing a previously issued invoice.
- Revision: a new immutable version that supersedes a prior document; never overwrite an issued document.

Suggested lifecycle: draft → issued → superseded / void. Credit notes are separately numbered and reference the invoice they adjust. Corrections create a new revision with reason and link to the superseded document. Do not label an invoice as a tax/VAT invoice or imply statutory compliance until legal/tax requirements are separately reviewed.

## Numbering and money
- Allocate document numbers server-side inside a database transaction, with a unique constraint. No client-supplied numbers.
- Use distinct prefixes such as PO, INV and CN, plus a server-generated sequence safe under concurrent requests and retries.
- Persist money in integer minor units (BDT poisha) or an explicitly agreed exact numeric representation. Never use JavaScript floating-point arithmetic as the financial source of truth.
- Snapshot line items and all amounts at issue time: description, grade/specification, quantity, unit, unit price, line subtotal, shipping, additional fees, discount, total, currency, delivery terms and permitted party display/contact details.
- Recompute totals server-side from validated values. Browser values are never authoritative.

## Payment status
Display Unpaid, Partial or Paid:
- Unpaid: verified/recorded amount paid is zero.
- Partial: verified/recorded amount paid is greater than zero and below invoice balance.
- Paid: verified/recorded amount paid covers invoice balance.

Status must be derived from an auditable payment/settlement ledger and reconciled with existing COD or payment-provider events. Never allow Buyer/Seller to mark an invoice Paid via a client-side field. Do not introduce new payment methods or collect payment credentials in this feature. If an order has no reliable payment evidence, show Pending verification rather than inventing a payment.

## Data and authorization design to validate against live schema
Proposed logical records (final table names and keys must follow existing schema after full migration/RLS audit):
- Trade document header: source order kind/id, document kind/number/version/status, buyer/seller/organization IDs, currency, totals, issued/accepted timestamps, creator, superseded document, correction reason and immutable content snapshot.
- Trade document lines: immutable line snapshots with quantity/unit/price/subtotal/specification.
- Buyer acceptance event: exact accepted quote/summary version, content hash, actor and timestamp.
- Payment allocations/events: link verified existing payment evidence to an invoice; append-only adjustments, no user-editable paid flag.
- Number sequence: transactionally allocated per document kind and any required period/tenant scope.

Do not create a parallel order or payment ledger if existing AGRIVA tables are authoritative. Inspect current bulk request/item/quote/award/selection tables, Marketplace order tables, payment events and organization snapshots before designing migrations.

## Security / RLS requirements
- Enable RLS on every exposed new table.
- Buyer reads only documents where they are the persisted buyer participant.
- Seller reads only documents where they are the persisted seller/verified organization participant and have the appropriate finance/order permission.
- Staff access follows existing organization role/capability matrix; catalog-only and read-only staff must not gain finance/document access.
- Admin access uses existing admin authorization helpers, not client metadata or self-selected roles.
- No user may change buyer_id, seller_id, organization_id, source order, document number, issued totals or immutable snapshots after issuance.
- Avoid broad authenticated policies, client-executable SECURITY DEFINER functions, or service-role secrets in browser code.
- PDF downloads enforce the same participant authorization as the underlying document. Prefer private storage or authorized server-side generation; never expose predictable public document URLs.

## User experience
Buyer dashboard:
- PO, Invoice and Credit Note lists; order reference; seller; issue date; total; payment status; PDF view/download.
- Custom Order clearly distinguishes request, quote selected, awaiting final terms, awaiting buyer acceptance, PO issued, invoice issued and fulfillment.
- Acceptance action appears only for the exact current final quote version.

Seller dashboard:
- Finance/documents view scoped to verified organization and existing finance capability.
- View issued documents, outstanding balances, partial/paid status and credit notes.
- Seller cannot rewrite an issued document or record an unverified payment.

Both parties:
- PDF and printable HTML use the same immutable snapshot.
- Display BDT, Bangladesh locale dates, stored units, unique document number, order reference, parties, itemized totals and delivery/payment terms.
- Accessible mobile layout and Bangla-first labels with English fallback.

## Required implementation stages

### Stage 0 — Read-only schema and workflow audit
- Inspect exact current PR head and all existing migrations.
- Trace Custom Order creation, quote submission/approval, item awards, final confirmation, Marketplace checkout, COD/payment events, buyer/seller dashboards and organization capabilities.
- Confirm Production and isolated staging identities. No hosted writes.
- Produce explicit table/RLS/storage migration plan and identify missing acceptance/payment events.

### Stage 1 — Database contract and tests
- Write a reviewed migration only after Stage 0.
- Add constraints, immutable document snapshots, transactional numbering, idempotent issue/acceptance RPCs and participant-scoped RLS.
- Test against disposable local Supabase only; replay all migrations and run security/advisor checks.
- Test concurrent number allocation, duplicate requests, unauthorized reads/writes, seller staff capability boundaries and immutable revisions.

### Stage 2 — Custom Order buyer acceptance and documents
- Implement final quote summary and explicit Buyer acceptance.
- Generate PO + Invoice only after acceptance.
- Add buyer/seller dashboard access, PDF/print rendering, version history and credit-note workflow.
- Test single-item and multi-item RFQ where different items have different sellers.

### Stage 3 — Regular Marketplace integration
- Attach the same document engine to new eligible Marketplace orders.
- Preserve existing COD/provider payment lifecycle and order idempotency.
- Do not backfill historical orders without auditable snapshots and approved mapping policy.

### Stage 4 — Release verification
- Exact-head CI, full local migration replay, authenticated browser E2E, RLS negative tests, mobile/desktop QA and fresh Preview for exact SHA.
- Verify backup and perform restore test before any Production migration.
- Independent review and explicit release approval required.
- No merge, hosted migration or Production deployment is authorized by this design document.

## Acceptance criteria
- No final PO/Invoice exists before Buyer accepts exact final price/terms.
- Duplicate/retried acceptance cannot issue duplicate documents.
- Every issued document has a unique server-generated number.
- PO, Invoice, revision and credit note preserve immutable audit trail.
- Payment status matches verified payment allocations/events; client edits cannot mark Paid.
- Buyer and correct Seller organization can access documents; unrelated users and unauthorized staff cannot.
- Multi-item RFQs correctly represent multiple sellers and item-level subtotals.
- Regular Marketplace orders use the same document renderer without altering checkout/payment behavior.
- All new exposed tables/storage objects have reviewed access controls.
- Local tests and exact-head CI pass; no Production write before backup/restore and explicit approval.
