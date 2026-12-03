# AGRIVA AI Maintenance — Read-only v1

## Scope

This first slice adds an admin-only maintenance overview and an optional AI analysis of aggregate application health data.

### Included

- Admin page: `/admin/maintenance`
- Read-only API: `GET /api/admin/maintenance/overview`
- Read-only AI analysis: `POST /api/admin/maintenance/analyze`
- Aggregate counts only for profiles, products, marketplace orders, and admin audit events
- Provider-key presence indicators (never expose key values)
- Server-side admin authorization using the existing `system.health.read` capability
- Private/no-store responses and bounded request body for AI analysis
- Shared Redis-backed per-admin rate limiting: 5 AI analyses per fixed 60-second window

## Required Preview/Production environment configuration

Set these variables in the intended Vercel environment before using AI analysis:

- `UPSTASH_REDIS_REST_URL`: HTTPS REST URL for a dedicated Upstash Redis database
- `UPSTASH_REDIS_REST_TOKEN`: write-capable REST token scoped to that dedicated database

Do not commit these values or put them in client-side variables. Configure Preview first, verify the feature, then separately decide whether Production should receive them. If either value is absent, Redis is unavailable, or its response is invalid, AI analysis fails closed with HTTP 503. The overview dashboard remains available. The limiter uses an atomic Redis Lua script and a per-admin key; it does not store prompts or user data.

## Explicitly not included

- No database writes, migrations, seed data, or schema changes
- No service-role key usage
- No product, user, or order row content returned
- No GitHub write, pull request creation, deployment, or Vercel configuration changes from the app
- No scheduled jobs, background agents, or automatic remediation
- No claim that an environment variable being present proves provider connectivity

## Security notes

- Both route handlers independently authorize the caller with `requireAdminApi("system.health.read")`.
- The admin page also uses `requireAdminPage("system.health.read")`.
- AI analysis receives only aggregate counts, status flags, and an optional operator note capped at 800 characters.
- The AI endpoint has no tools and cannot execute maintenance actions.
- The AI route applies a shared per-admin limit of 5 requests per fixed 60-second window before reading the snapshot or calling OpenAI.
- Rate-limit service errors fail closed; no in-memory fallback is used because it would not be reliable across serverless instances.
- OpenAI model calls are bounded by a 15-second timeout and 650 output tokens.
- Every endpoint response is marked private and non-cacheable.

## Follow-up before enabling automation

1. Configure and verify a dedicated Upstash Redis instance in Preview; add Production variables only after a separate review.
2. Add explicit Vercel deployment/runtime telemetry via a least-privilege integration.
3. Add a reviewed approval queue and append-only maintenance audit events before introducing any write-capable tool.
4. Add integration tests for unauthenticated, non-admin, admin, provider-timeout, rate-limit, and read-only guarantees.
5. Add scheduled checks only after the approval, alerting, and rate-limit design is reviewed.
