# AGRIVA Meta CAPI — Staging Test Events Runbook

## Purpose
Validate server-side Lead/Purchase delivery in Meta Test Events without sending production conversions. This is a checklist only; it does not authorize test orders, production changes, live Meta events, or campaign edits.

## Current guardrails
- Keep the GitHub repository variable `META_OUTBOX_SCHEDULER_ENABLED` unset or `false`. The workflow currently targets `https://agriva.com.bd/api/cron/meta-outbox`; enabling it would call the production domain.
- Keep production `META_CAPI_ENABLED` unset or `false` until a separate production release approval.
- Do not configure the GitHub Actions scheduler for staging. Use the staging deployment's own protected dispatcher endpoint only after explicit approval.
- Do not use production customer/order data for staging.
- Never paste Pixel IDs, access tokens, service-role keys, or cron secrets into chat, source files, logs, or screenshots.

## Staging-only environment
Use a separate non-production Vercel deployment and a separate non-production Supabase project/database. Do not point staging at the production database.

Configure these values only in the staging deployment's server-side environment:
- `META_CAPI_ENABLED=true` — staging only, after a test event code and credentials are ready.
- `META_PIXEL_ID` — the Pixel selected for the controlled Test Events session.
- `META_CONVERSIONS_API_ACCESS_TOKEN` — server-only token with the required Conversions API permission.
- `META_GRAPH_API_VERSION` — supported Graph API version, formatted like `vNN.0`.
- `META_CAPI_TEST_EVENT_CODE` — temporary code copied from Events Manager > Test Events.
- `META_CAPI_EVENT_SOURCE_URL` — exact HTTPS origin/root of the staging site, without query string or fragment.
- `META_OUTBOX_CRON_SECRET` — unique staging-only random secret for the staging dispatcher.
- `SUPABASE_SERVICE_ROLE_KEY` — service-role key for the staging Supabase project only.
- `NEXT_PUBLIC_SUPABASE_URL` — staging Supabase project URL.

The transport validates the configured event source URL and rejects non-HTTPS URLs, credentials, query strings, and fragments. If it is omitted, the event source URL defaults to the production canonical site; therefore set it explicitly for staging.

## Controlled verification sequence
1. Confirm the deployment URL is a non-production preview/staging URL and its Supabase URL/ref is not the production project.
2. Confirm the selected Pixel is visible in Events Manager and that Test Events is open.
3. Copy the temporary Test Event Code into the staging environment only. Keep it out of source control.
4. Add the staging server variables above. Keep all credentials server-side; never use `NEXT_PUBLIC_` for secrets.
5. Deploy only the staging/preview branch. Confirm the preview deployment contains the current approved commit.
6. Verify the consent banner and consent persistence in a clean browser session. Without marketing consent, no marketing Pixel event or server CAPI event should be sent.
7. Only after separate user approval, create a synthetic staging-only COD checkout to verify one Lead appears in Test Events. Confirm browser and server copies share the same event name and event ID; check deduplication in Events Manager.
8. Only after separate approval, reconcile a synthetic staging COD collection to full payment and manually invoke the staging dispatcher with its staging cron secret. Confirm one Purchase appears in Test Events with the stable purchase event ID and canonical BDT amount.
9. Confirm no customer PII appears in the event payload, application logs, or test artifacts.
10. Remove the temporary Test Event Code and disable staging CAPI after the test. Rotate temporary credentials if they were exposed.

## Purchase dispatcher note
The checked-in scheduled workflow is intentionally unsuitable for staging because its URL is the production domain. Do not enable it for this runbook. If staging Purchase verification is approved, call the staging deployment's `/api/cron/meta-outbox` endpoint manually with the staging-only `META_OUTBOX_CRON_SECRET`; do not call the production domain.

## Meta account prerequisites
A previous account state showed Meta requiring business/account verification before CAPI could be used. Re-check Events Manager / Business Settings before attempting delivery. If Meta still blocks the account, stop; do not work around the restriction or switch to a live Pixel/token. Resolve the account verification requirement through Meta's official flow.

## Evidence to record
- Preview deployment URL and commit SHA.
- Staging Supabase project reference (never credentials).
- Pixel selected and timestamp of Test Events session.
- Test Event Code configured (record only that it was configured; do not retain the code).
- Lead and Purchase event IDs, event counts, deduplication status, and BDT values.
- Consent-denied negative check.
- Confirmation that production DB, campaigns, orders, SMS, and production deployment were untouched.

## Exit criteria
Staging verification is complete only when approved synthetic events appear in Test Events, consent-denied requests are blocked, Lead deduplication is confirmed, Purchase follows full collection only, and no PII is transmitted. Production release remains a separate explicit decision.


Preview safety: the CAPI runtime requires an explicit `META_CAPI_EVENT_SOURCE_URL` whenever `VERCEL_ENV=preview` and rejects the production `agriva.com.bd` hostname. Production retains the canonical AGRIVA URL default.
