# AGRIVA Notification Center — readiness and security requirements

**Status:** Design/audit only. No customer-facing notification inbox is implemented by this document.

## Current implementation

The current notification UI is an admin-only order bell:

- UI: `components/admin/shell/OrderNotificationBell.tsx`
- Feed: `/api/admin/recent-orders`
- Authorization: the feed requires the existing `orders.read` admin capability.
- The admin bell polls the feed, maintains a browser-local seen cursor, and offers optional browser alerts.

This feed is not a general user notification service. It must not be exposed to farmers, buyers, sellers, transport partners, job seekers or employers.

The source/route audit did not find a general user notification inbox route, recipient-scoped notification table, or cross-module event producers.

## Target user experience

One Bangla-first **আমার আপডেট** inbox that can eventually show:

1. Buyer and farmer order status changes.
2. Seller application submitted, correction requested, resubmitted and approved/rejected.
3. Transport quote, booking and delivery status changes.
4. Buyer-demand responses and relevant RFQ updates.
5. Job application and employer-post review updates.

Each notification should contain a short explanation, time, category and a deep link to the existing authoritative record page. The destination page must continue to enforce its own access checks.

## Required backend/security approval

The following is a separate additive backend scope; do not implement it as a UX-only patch:

- Define stable event types and the authoritative producer for each event.
- Store recipient user ID, event type, entity type/ID, creation time, read time and a deduplication key. Do not store sensitive evidence URLs or unnecessary PII in notification payloads.
- Allow event creation only from trusted server-side producers. End users must not be able to create arbitrary notifications.
- RLS must limit reads and read-state updates to the recipient. Admin access must continue through explicit existing capability checks.
- Re-check authorization on every deep link; notification visibility must never grant access to the underlying order, application, booking or job.
- Define retention, duplicate suppression, event retry, polling backoff, optional browser permission and offline behavior.
- Add local Supabase integration tests for recipient isolation, producer authorization, RLS, deduplication and deep-link access.

## Low-bandwidth and accessibility requirements

- Do not poll continuously while the tab is hidden.
- Use backoff and a small page size; support manual refresh and a clear stale/error state.
- Browser notifications must be opt-in and must not be required to use the inbox.
- Provide keyboard-accessible unread state, plain-language labels and reduced-motion behavior.
- Do not announce every background poll to screen readers.

## Safe interim experience

Until a user notification event model is approved, use the role-aware **My Activity** hub to route users to existing authoritative record pages. Do not fabricate notification counts, simulate status events, or reuse the admin-only recent-orders endpoint.
