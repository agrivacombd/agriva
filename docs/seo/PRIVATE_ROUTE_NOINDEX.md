# Private-route noindex and crawler access

AGRIVA account, transaction and administration pages are not search landing pages.

The private-route proxy response adds `X-Robots-Tag: noindex, nofollow` for the configured private path prefixes. Robots rules should not disallow the general search crawler from reading those noindex headers; otherwise a URL can remain indexed without the crawler seeing the directive. The API prefix remains disallowed.

These controls are not authorization. Every private page, API and server action must continue to enforce authentication and permissions independently.

After release, sample anonymous responses for dashboard, cart, checkout, profile, orders and seller routes, then verify affected URLs in Search Console. A noindex directive does not instantly remove a URL from search.

Post-release check: test anonymous requests to representative private paths and confirm the noindex response header is present. Then use Search Console URL inspection to verify the removal request has been processed; robots.txt alone is not an access-control mechanism.


Post-sync validation: this branch includes the current main baseline; run the full CI suite against the updated head before merge.
