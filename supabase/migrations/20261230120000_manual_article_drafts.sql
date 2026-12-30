-- Allow admin-authored articles that are not tied to a search opportunity.
-- Existing opportunity-generated drafts remain linked and keep their current workflow.
ALTER TABLE public.content_drafts
  ALTER COLUMN opportunity_id DROP NOT NULL;

ALTER TABLE public.content_drafts
  DROP CONSTRAINT IF EXISTS content_drafts_opportunity_id_fkey;

ALTER TABLE public.content_drafts
  ADD CONSTRAINT content_drafts_opportunity_id_fkey
  FOREIGN KEY (opportunity_id)
  REFERENCES public.content_opportunities(id)
  ON DELETE SET NULL;

CREATE OR REPLACE FUNCTION public.admin_create_manual_article_draft(
  p_title text,
  p_slug text,
  p_meta_title text,
  p_meta_description text,
  p_primary_keyword text,
  p_secondary_keywords text[],
  p_search_intent text,
  p_body_markdown text
)
RETURNS public.content_drafts
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  result public.content_drafts;
  normalized_slug text := lower(trim(p_slug));
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_admin() THEN
    RAISE EXCEPTION 'Admin role required' USING ERRCODE = '42501';
  END IF;
  IF nullif(trim(p_title), '') IS NULL OR length(trim(p_title)) > 160 THEN
    RAISE EXCEPTION 'Article title is required and must be 160 characters or fewer';
  END IF;
  IF normalized_slug IS NULL OR normalized_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' OR length(normalized_slug) > 180 THEN
    RAISE EXCEPTION 'Article slug must be lowercase kebab-case';
  END IF;
  IF nullif(trim(p_primary_keyword), '') IS NULL OR length(trim(p_primary_keyword)) > 160 THEN
    RAISE EXCEPTION 'Primary keyword is required';
  END IF;
  IF nullif(trim(p_body_markdown), '') IS NULL OR length(p_body_markdown) > 50000 THEN
    RAISE EXCEPTION 'Article body is required and must be 50000 characters or fewer';
  END IF;
  IF EXISTS (SELECT 1 FROM public.content_drafts WHERE content_type = 'article' AND slug = normalized_slug) THEN
    RAISE EXCEPTION 'Article slug already exists' USING ERRCODE = '23505';
  END IF;

  INSERT INTO public.content_drafts (
    opportunity_id, content_type, title, slug, meta_title, meta_description,
    primary_keyword, secondary_keywords, search_intent, body_markdown,
    status, created_by
  ) VALUES (
    NULL, 'article', trim(p_title), normalized_slug,
    nullif(trim(coalesce(p_meta_title, '')), ''),
    nullif(trim(coalesce(p_meta_description, '')), ''),
    trim(p_primary_keyword),
    coalesce(p_secondary_keywords, '{}'::text[]),
    coalesce(nullif(trim(p_search_intent), ''), 'informational'),
    p_body_markdown, 'draft', auth.uid()
  )
  RETURNING * INTO result;

  INSERT INTO public.admin_audit_log(admin_id, action, entity_type, entity_id, metadata)
  VALUES (
    auth.uid(), 'content.article_draft_created', 'content_draft', result.id,
    jsonb_build_object('title', result.title, 'slug', result.slug, 'source', 'manual')
  );
  RETURN result;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_create_manual_article_draft(text,text,text,text,text,text[],text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_create_manual_article_draft(text,text,text,text,text,text[],text,text) TO authenticated;
