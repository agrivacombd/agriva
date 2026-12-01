DO $$
DECLARE
  v_rls boolean;
BEGIN
  SELECT c.relrowsecurity INTO v_rls
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relname = 'seo_landing_pages';

  IF v_rls IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'SEO landing pages must retain row-level security';
  END IF;

  IF NOT has_column_privilege('anon', 'public.seo_landing_pages', 'reviewed_at', 'SELECT')
    OR NOT has_column_privilege('anon', 'public.seo_landing_pages', 'source_links', 'SELECT')
    OR NOT has_column_privilege('anon', 'public.seo_landing_pages', 'page_type', 'SELECT') THEN
    RAISE EXCEPTION 'Public rendering is missing explicitly granted editorial columns';
  END IF;

  IF has_column_privilege('anon', 'public.seo_landing_pages', 'review_due_at', 'SELECT') THEN
    RAISE EXCEPTION 'Internal editorial review due dates must not be publicly readable';
  END IF;

  IF has_table_privilege('anon', 'public.seo_landing_pages', 'INSERT')
    OR has_table_privilege('anon', 'public.seo_landing_pages', 'UPDATE')
    OR has_table_privilege('anon', 'public.seo_landing_pages', 'DELETE') THEN
    RAISE EXCEPTION 'Anonymous users must not mutate SEO landing pages';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'seo_landing_pages'
      AND column_name = 'primary_keyword' AND is_nullable = 'YES'
  ) THEN
    RAISE EXCEPTION 'Primary keyword metadata column is missing';
  END IF;

  BEGIN
    INSERT INTO public.seo_landing_pages (slug, title, page_type)
    VALUES ('invalid-page-type', 'Invalid page type fixture', 'doorway');
    RAISE EXCEPTION 'Unsupported page_type was accepted';
  EXCEPTION WHEN check_violation THEN
    NULL;
  END;

  BEGIN
    INSERT INTO public.seo_landing_pages (slug, title, source_links)
    VALUES ('invalid-source-links', 'Invalid source links fixture', '{"url":"https://example.com"}'::jsonb);
    RAISE EXCEPTION 'Non-array source_links were accepted';
  EXCEPTION WHEN check_violation THEN
    NULL;
  END;
END $$;
