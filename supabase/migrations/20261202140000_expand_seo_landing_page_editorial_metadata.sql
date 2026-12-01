-- Extend the existing reviewed SEO landing-page CMS with search intent,
-- topic mapping, source attribution and optional authorship metadata.
ALTER TABLE public.seo_landing_pages
  ADD COLUMN IF NOT EXISTS page_type text NOT NULL DEFAULT 'guide',
  ADD COLUMN IF NOT EXISTS search_intent text NOT NULL DEFAULT 'informational',
  ADD COLUMN IF NOT EXISTS locale text NOT NULL DEFAULT 'bn-BD',
  ADD COLUMN IF NOT EXISTS primary_keyword text,
  ADD COLUMN IF NOT EXISTS secondary_keywords text[] NOT NULL DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS topic_cluster text,
  ADD COLUMN IF NOT EXISTS audience text,
  ADD COLUMN IF NOT EXISTS source_links jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS related_urls text[] NOT NULL DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS author_name text,
  ADD COLUMN IF NOT EXISTS reviewer_name text,
  ADD COLUMN IF NOT EXISTS content_reviewed_at timestamptz,
  ADD COLUMN IF NOT EXISTS hero_image_url text,
  ADD COLUMN IF NOT EXISTS hero_image_alt text,
  ADD COLUMN IF NOT EXISTS review_due_at timestamptz;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'seo_landing_pages_page_type_check') THEN
    ALTER TABLE public.seo_landing_pages
      ADD CONSTRAINT seo_landing_pages_page_type_check
      CHECK (page_type IN ('guide','category','service','tool','local_service','product_landing'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'seo_landing_pages_search_intent_check') THEN
    ALTER TABLE public.seo_landing_pages
      ADD CONSTRAINT seo_landing_pages_search_intent_check
      CHECK (search_intent IN ('informational','commercial','transactional','local'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'seo_landing_pages_locale_check') THEN
    ALTER TABLE public.seo_landing_pages
      ADD CONSTRAINT seo_landing_pages_locale_check
      CHECK (locale IN ('bn-BD','en-BD'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'seo_landing_pages_keywords_limit_check') THEN
    ALTER TABLE public.seo_landing_pages
      ADD CONSTRAINT seo_landing_pages_keywords_limit_check
      CHECK (cardinality(secondary_keywords) <= 20);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'seo_landing_pages_source_links_array_check') THEN
    ALTER TABLE public.seo_landing_pages
      ADD CONSTRAINT seo_landing_pages_source_links_array_check
      CHECK (jsonb_typeof(source_links) = 'array');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'seo_landing_pages_related_urls_limit_check') THEN
    ALTER TABLE public.seo_landing_pages
      ADD CONSTRAINT seo_landing_pages_related_urls_limit_check
      CHECK (cardinality(related_urls) <= 20);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'seo_landing_pages_hero_image_url_check') THEN
    ALTER TABLE public.seo_landing_pages
      ADD CONSTRAINT seo_landing_pages_hero_image_url_check
      CHECK (hero_image_url IS NULL OR (hero_image_url LIKE '/%' AND hero_image_url NOT LIKE '//%' AND position(E'\\' in hero_image_url) = 0) OR hero_image_url ~ '^https://');
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS seo_landing_pages_discovery_idx
  ON public.seo_landing_pages (locale, page_type, search_intent, topic_cluster, status)
  WHERE status = 'published' AND noindex = false;

-- Public rendering uses only explicitly granted, non-sensitive editorial fields.
GRANT SELECT (
  reviewed_at, page_type, search_intent, locale, primary_keyword,
  secondary_keywords, topic_cluster, audience, source_links, related_urls,
  author_name, reviewer_name, content_reviewed_at, hero_image_url,
  hero_image_alt, review_due_at
) ON public.seo_landing_pages TO anon;
