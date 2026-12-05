-- Reporting and admin moderation for verified Plant Market buyer reviews.
BEGIN;

ALTER TABLE public.plant_market_product_reviews
  ADD COLUMN IF NOT EXISTS moderated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS moderated_at timestamptz,
  ADD COLUMN IF NOT EXISTS moderation_note text;

GRANT SELECT (status) ON public.plant_market_product_reviews TO authenticated;

CREATE TABLE IF NOT EXISTS public.plant_market_product_review_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  review_id uuid NOT NULL REFERENCES public.plant_market_product_reviews(id) ON DELETE CASCADE,
  reporter_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reason text NOT NULL CHECK (reason IN ('spam','offensive','misleading','irrelevant','other')),
  details text NOT NULL DEFAULT '' CHECK (char_length(btrim(details)) <= 500),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','resolved','dismissed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  resolved_at timestamptz,
  resolution_note text,
  UNIQUE (review_id, reporter_id)
);

CREATE INDEX IF NOT EXISTS plant_market_review_reports_queue_idx
  ON public.plant_market_product_review_reports(status, created_at DESC);
CREATE INDEX IF NOT EXISTS plant_market_review_reports_review_idx
  ON public.plant_market_product_review_reports(review_id, created_at DESC);

ALTER TABLE public.plant_market_product_review_reports ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.plant_market_product_review_reports FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.plant_market_product_review_reports TO authenticated;
CREATE POLICY plant_market_review_reports_admin_read
  ON public.plant_market_product_review_reports
  FOR SELECT TO authenticated USING (public.is_admin());

CREATE TABLE IF NOT EXISTS public.plant_market_product_review_moderation_audit (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  review_id uuid NOT NULL REFERENCES public.plant_market_product_reviews(id) ON DELETE RESTRICT,
  report_id uuid REFERENCES public.plant_market_product_review_reports(id) ON DELETE SET NULL,
  actor_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  action text NOT NULL CHECK (action IN ('hidden','restored','report_resolved','report_dismissed')),
  reason text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS plant_market_review_moderation_audit_idx
  ON public.plant_market_product_review_moderation_audit(review_id, created_at DESC);
ALTER TABLE public.plant_market_product_review_moderation_audit ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.plant_market_product_review_moderation_audit FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.plant_market_product_review_moderation_audit TO authenticated;
CREATE POLICY plant_market_review_moderation_audit_admin_read
  ON public.plant_market_product_review_moderation_audit
  FOR SELECT TO authenticated USING (public.is_admin());

CREATE OR REPLACE FUNCTION public.report_plant_market_product_review(
  p_review_id uuid, p_reason text, p_details text DEFAULT ''
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth, pg_temp
AS $function$
DECLARE
  v_reporter uuid := auth.uid();
  v_review_buyer uuid;
  v_review_product uuid;
  v_review_status text;
  v_report_id uuid;
BEGIN
  IF v_reporter IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;
  IF p_review_id IS NULL OR p_reason IS NULL OR p_reason NOT IN ('spam','offensive','misleading','irrelevant','other')
     OR char_length(btrim(coalesce(p_details,''))) > 500 THEN
    RAISE EXCEPTION 'Invalid report input' USING ERRCODE = '22023';
  END IF;
  SELECT product_id, buyer_id, status INTO v_review_product, v_review_buyer, v_review_status
    FROM public.plant_market_product_reviews WHERE id = p_review_id FOR SHARE;
  IF NOT FOUND OR v_review_status <> 'published' THEN
    RAISE EXCEPTION 'Review is not available for reporting' USING ERRCODE = '22023';
  END IF;
  IF v_review_buyer = v_reporter THEN
    RAISE EXCEPTION 'You cannot report your own review' USING ERRCODE = '42501';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.plant_market_order_items oi
    JOIN public.plant_market_orders o ON o.id = oi.order_id
    WHERE oi.product_id = v_review_product
      AND o.buyer_id = v_reporter
      AND o.status IN ('delivered','completed')
  ) THEN
    RAISE EXCEPTION 'A delivered or completed purchase is required to report a review' USING ERRCODE = '42501';
  END IF;
  INSERT INTO public.plant_market_product_review_reports(review_id, reporter_id, reason, details)
  VALUES (p_review_id, v_reporter, p_reason, btrim(coalesce(p_details,'')))
  RETURNING id INTO v_report_id;
  RETURN v_report_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.admin_moderate_plant_market_product_review(
  p_review_id uuid, p_action text, p_reason text
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth, pg_temp
AS $function$
DECLARE
  v_actor uuid := auth.uid();
  v_status text;
  v_next_status text;
  v_reason text := btrim(coalesce(p_reason,''));
BEGIN
  IF v_actor IS NULL OR public.is_admin() IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Admin access required' USING ERRCODE = '42501';
  END IF;
  IF p_review_id IS NULL OR p_action IS NULL OR p_action NOT IN ('hide','restore')
     OR char_length(v_reason) > 500
     OR (p_action = 'hide' AND char_length(v_reason) < 5) THEN
    RAISE EXCEPTION 'Invalid moderation input' USING ERRCODE = '22023';
  END IF;
  v_next_status := CASE WHEN p_action = 'hide' THEN 'hidden' ELSE 'published' END;
  SELECT status INTO v_status FROM public.plant_market_product_reviews
    WHERE id = p_review_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Review not found' USING ERRCODE = 'P0002';
  END IF;
  IF v_status = v_next_status THEN
    RAISE EXCEPTION 'Review already has requested status' USING ERRCODE = '23505';
  END IF;
  UPDATE public.plant_market_product_reviews
    SET status = v_next_status,
        moderated_by = v_actor,
        moderated_at = now(),
        moderation_note = NULLIF(v_reason,'')
    WHERE id = p_review_id;
  INSERT INTO public.plant_market_product_review_moderation_audit(review_id, actor_id, action, reason)
    VALUES (p_review_id, v_actor, CASE WHEN p_action = 'hide' THEN 'hidden' ELSE 'restored' END, v_reason);
  RETURN true;
END;
$function$;

CREATE OR REPLACE FUNCTION public.admin_resolve_plant_market_product_review_report(
  p_report_id uuid, p_status text, p_note text DEFAULT ''
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth, pg_temp
AS $function$
DECLARE
  v_actor uuid := auth.uid();
  v_review_id uuid;
  v_current_status text;
  v_note text := btrim(coalesce(p_note,''));
BEGIN
  IF v_actor IS NULL OR public.is_admin() IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Admin access required' USING ERRCODE = '42501';
  END IF;
  IF p_report_id IS NULL OR p_status IS NULL OR p_status NOT IN ('resolved','dismissed')
     OR char_length(v_note) > 500 THEN
    RAISE EXCEPTION 'Invalid report resolution input' USING ERRCODE = '22023';
  END IF;
  SELECT review_id, status INTO v_review_id, v_current_status
    FROM public.plant_market_product_review_reports WHERE id = p_report_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Report not found' USING ERRCODE = 'P0002';
  END IF;
  IF v_current_status <> 'open' THEN
    RAISE EXCEPTION 'Report is already closed' USING ERRCODE = '23505';
  END IF;
  UPDATE public.plant_market_product_review_reports
    SET status = p_status, resolved_by = v_actor, resolved_at = now(),
        resolution_note = NULLIF(v_note,'')
    WHERE id = p_report_id;
  INSERT INTO public.plant_market_product_review_moderation_audit(
    review_id, report_id, actor_id, action, reason
  ) VALUES (
    v_review_id, p_report_id, v_actor,
    CASE WHEN p_status = 'resolved' THEN 'report_resolved' ELSE 'report_dismissed' END,
    v_note
  );
  RETURN true;
END;
$function$;

REVOKE ALL ON FUNCTION public.report_plant_market_product_review(uuid,text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.report_plant_market_product_review(uuid,text,text) TO authenticated;
REVOKE ALL ON FUNCTION public.admin_moderate_plant_market_product_review(uuid,text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_moderate_plant_market_product_review(uuid,text,text) TO authenticated;
REVOKE ALL ON FUNCTION public.admin_resolve_plant_market_product_review_report(uuid,text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_resolve_plant_market_product_review_report(uuid,text,text) TO authenticated;

COMMENT ON TABLE public.plant_market_product_review_reports IS
  'Private buyer-submitted reports about public Plant Market reviews; readable only by admins.';
COMMENT ON TABLE public.plant_market_product_review_moderation_audit IS
  'Append-only audit events for Plant Market review moderation and report resolution.';

COMMIT;
