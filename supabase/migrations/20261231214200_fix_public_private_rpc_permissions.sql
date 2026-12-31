-- Repair anonymous public RPCs after the production-only private-schema wrapper refactor.
-- Keep the private schema unexposed to anon; expose only these narrow, validated public RPCs.

CREATE OR REPLACE FUNCTION public.get_public_site_settings()
RETURNS TABLE(key text, value text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
  SELECT s.key, s.value
  FROM public.site_settings s
  WHERE s.key IN (
    'site_name',
    'support_phone',
    'support_email',
    'homepage_notice',
    'homepage_hero_title',
    'homepage_hero_subtitle',
    'cod_enabled'
  );
$$;

REVOKE ALL ON FUNCTION public.get_public_site_settings() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_site_settings() TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.resolve_reseller_link(p_code text)
RETURNS TABLE(product_id uuid, expires_at timestamptz)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
  SELECT rl.product_id, rl.expires_at
  FROM public.reseller_links rl
  JOIN public.products p ON p.id = rl.product_id
  WHERE p_code IS NOT NULL
    AND length(p_code) BETWEEN 1 AND 64
    AND rl.code = p_code
    AND rl.expires_at > now()
    AND p.status = 'active'
    AND p.stock > 0
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.resolve_reseller_link(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.resolve_reseller_link(text) TO anon, authenticated, service_role;

-- The referral redirect needs only success/failure. Never return the attribution row.
DROP FUNCTION IF EXISTS public.record_attribution_session(text, text, uuid, integer);

CREATE FUNCTION public.record_attribution_session(
  p_code text,
  p_visitor_token text,
  p_product_id uuid,
  p_days integer DEFAULT 15
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  r public.reseller_links;
BEGIN
  IF p_days IS NULL OR p_days < 1 OR p_days > 30 THEN
    RAISE EXCEPTION 'Invalid attribution window' USING ERRCODE = '22023';
  END IF;

  IF p_product_id IS NULL
     OR p_code IS NULL
     OR length(btrim(p_code)) = 0
     OR length(p_code) > 64 THEN
    RAISE EXCEPTION 'Invalid referral link input' USING ERRCODE = '22023';
  END IF;

  IF p_visitor_token IS NULL
     OR length(p_visitor_token) < 16
     OR length(p_visitor_token) > 128
     OR p_visitor_token !~ '[^[:space:]]' THEN
    RAISE EXCEPTION 'Invalid visitor token' USING ERRCODE = '22023';
  END IF;

  SELECT *
  INTO r
  FROM public.reseller_links
  WHERE code = p_code
    AND product_id = p_product_id
    AND expires_at > now();

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Referral link is invalid or expired' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.attribution_sessions(
    reseller_id, product_id, code, visitor_token, expires_at
  )
  VALUES (
    r.reseller_id,
    r.product_id,
    r.code,
    p_visitor_token,
    least(r.expires_at, now() + make_interval(days => p_days))
  )
  ON CONFLICT (code, visitor_token, product_id)
  DO UPDATE
    SET expires_at = greatest(
      public.attribution_sessions.expires_at,
      excluded.expires_at
    );
END;
$$;

REVOKE ALL ON FUNCTION public.record_attribution_session(text, text, uuid, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_attribution_session(text, text, uuid, integer)
  TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.track_search(
  p_query text,
  p_session_id text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  cleaned text;
  normalized text;
  uid uuid;
BEGIN
  IF p_query IS NULL OR length(p_query) > 1000 THEN
    RETURN;
  END IF;

  IF p_session_id IS NOT NULL
     AND (length(p_session_id) < 1 OR length(p_session_id) > 128 OR length(btrim(p_session_id)) = 0) THEN
    RETURN;
  END IF;

  cleaned := regexp_replace(trim(p_query), '\\s+', ' ', 'g');
  IF length(cleaned) < 2 OR length(cleaned) > 200 THEN
    RETURN;
  END IF;

  normalized := lower(cleaned);
  uid := auth.uid();

  INSERT INTO public.search_queries(
    query, normalized_query, user_id, session_id, search_count, first_seen_at, last_seen_at
  )
  VALUES (cleaned, normalized, uid, p_session_id, 1, now(), now())
  ON CONFLICT (normalized_query)
  DO UPDATE SET
    query = excluded.query,
    search_count = public.search_queries.search_count + 1,
    last_seen_at = now();
END;
$$;

REVOKE ALL ON FUNCTION public.track_search(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.track_search(text, text) TO anon, authenticated, service_role;

-- This RPC returns reseller identifiers and is only needed by authenticated checkout.
DO $migration$
BEGIN
  IF to_regprocedure('public.resolve_reseller_attribution(text,text,uuid)') IS NOT NULL THEN
    REVOKE ALL ON FUNCTION public.resolve_reseller_attribution(text, text, uuid) FROM PUBLIC, anon;
    GRANT EXECUTE ON FUNCTION public.resolve_reseller_attribution(text, text, uuid) TO authenticated, service_role;
  END IF;

  -- These private implementations are no longer public API entry points.
  IF to_regprocedure('private.get_public_site_settings()') IS NOT NULL THEN
    REVOKE ALL ON FUNCTION private.get_public_site_settings() FROM PUBLIC, anon, authenticated;
  END IF;
  IF to_regprocedure('private.resolve_reseller_link(text)') IS NOT NULL THEN
    REVOKE ALL ON FUNCTION private.resolve_reseller_link(text) FROM PUBLIC, anon, authenticated;
  END IF;
  IF to_regprocedure('private.record_attribution_session(text,text,uuid,integer)') IS NOT NULL THEN
    REVOKE ALL ON FUNCTION private.record_attribution_session(text, text, uuid, integer) FROM PUBLIC, anon, authenticated;
  END IF;
  IF to_regprocedure('private.track_search(text,text)') IS NOT NULL THEN
    REVOKE ALL ON FUNCTION private.track_search(text, text) FROM PUBLIC, anon, authenticated;
  END IF;
  IF to_regprocedure('private.resolve_reseller_attribution(text,text,uuid)') IS NOT NULL THEN
    REVOKE ALL ON FUNCTION private.resolve_reseller_attribution(text, text, uuid) FROM PUBLIC, anon;
    GRANT EXECUTE ON FUNCTION private.resolve_reseller_attribution(text, text, uuid) TO authenticated, service_role;
  END IF;
END
$migration$;
