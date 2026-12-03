# AGRIVA Organization and ContactPoint schema verification

The Organization entity uses only public details already displayed on AGRIVA's Contact page:
- Official phone: +8801717504028
- Support email: agriva.com.bd@gmail.com
- Contact URL: https://agriva.com.bd/contact-us
- Area served: Bangladesh

Do not add a street address, Google Business Profile coordinates, sameAs social URLs, review ratings or certifications without an owner-confirmed public source. Validate the JSON-LD against the visible Contact page after release.

The schema regression test validates the structured-data source and official contact page fields. After release, validate the rendered JSON-LD on the live homepage and confirm it matches the visible contact details.


## Online-only nationwide service model

AGRIVA is online-only and serves Bangladesh nationwide through its website and digital contact channels. It has no public walk-in storefront or public office. Keep the Organization entity as `Organization`, not `LocalBusiness`; do not add a street address, geo coordinates, opening hours or a Google Business Profile unless the operating model changes and eligibility is confirmed. `areaServed: Country(Bangladesh)` describes the platform's service market; product delivery/service availability must remain subject to seller, product and destination checks. The About and Contact pages state this clearly, and the regression test rejects accidental LocalBusiness/PostalAddress markup.
