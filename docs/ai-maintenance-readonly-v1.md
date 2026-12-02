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
- OpenAI model calls are bounded by a 15-second timeout and 650 output tokens.
- Every endpoint response is marked private and non-cacheable.

## Follow-up before enabling automation

1. Add a shared, durable per-admin rate limit for AI analysis.
2. Add explicit Vercel deployment/runtime telemetry via a least-privilege integration.
3. Add a reviewed approval queue and append-only maintenance audit events before introducing any write-capable tool.
4. Add integration tests for unauthenticated, non-admin, admin, provider-timeout, and read-only guarantees.
5. Add scheduled checks only after the approval, alerting, and rate-limit design is reviewed.
