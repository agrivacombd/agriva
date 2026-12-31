-- Public article detail pages select reviewed_at for visible editorial freshness.
-- Keep the grant column-scoped; do not expose additional content_drafts fields.
GRANT SELECT (reviewed_at) ON TABLE public.content_drafts TO anon;
