-- Verified-buyer Plant Market reviews. A review can only be created by the
-- authenticated buyer for an order item whose order is delivered or completed.
BEGIN;

CREATE TABLE IF NOT EXISTS public.plant_market_product_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.plant_market_products(id) ON DELETE RESTRICT,
  order_item_id uuid NOT NULL UNIQUE REFERENCES public.plant_market_order_items(id) ON DELETE RESTRICT,
  buyer_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
  review text NOT NULL CHECK (char_length(btrim(review)) BETWEEN 10 AND 1500),
  status text NOT NULL DEFAULT 'published' CHECK (status IN ('published','hidden')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS plant_market_product_reviews_public_idx
  ON public.plant_market_product_reviews(product_id, created_at DESC)
  WHERE status = 'published';

ALTER TABLE public.plant_market_product_reviews ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.plant_market_product_reviews FROM PUBLIC, anon, authenticated;
GRANT SELECT (id, product_id, rating, review, created_at)
  ON public.plant_market_product_reviews TO anon, authenticated;

DROP POLICY IF EXISTS plant_market_product_reviews_anon_read
  ON public.plant_market_product_reviews;
CREATE POLICY plant_market_product_reviews_anon_read
  ON public.plant_market_product_reviews
  FOR SELECT TO anon USING (status = 'published');

DROP POLICY IF EXISTS plant_market_product_reviews_authenticated_read
  ON public.plant_market_product_reviews;
CREATE POLICY plant_market_product_reviews_authenticated_read
  ON public.plant_market_product_reviews
  FOR SELECT TO authenticated
  USING (status = 'published' OR buyer_id = (SELECT auth.uid()) OR public.is_admin());

CREATE OR REPLACE FUNCTION public.submit_plant_market_product_review(
  p_order_item_id uuid,
  p_rating integer,
  p_review text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth, pg_temp
AS $function$
DECLARE
  v_buyer_id uuid := auth.uid();
  v_product_id uuid;
  v_order_buyer_id uuid;
  v_order_seller_id uuid;
  v_order_status text;
  v_review_id uuid;
BEGIN
  IF v_buyer_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;
  IF p_order_item_id IS NULL OR p_rating IS NULL OR p_rating NOT BETWEEN 1 AND 5
     OR p_review IS NULL OR char_length(btrim(p_review)) NOT BETWEEN 10 AND 1500 THEN
    RAISE EXCEPTION 'Invalid review input' USING ERRCODE = '22023';
  END IF;

  SELECT oi.product_id, o.buyer_id, o.seller_id, o.status
    INTO v_product_id, v_order_buyer_id, v_order_seller_id, v_order_status
  FROM public.plant_market_order_items oi
  JOIN public.plant_market_orders o ON o.id = oi.order_id
  WHERE oi.id = p_order_item_id
  FOR SHARE OF o, oi;

  IF NOT FOUND OR v_order_buyer_id IS DISTINCT FROM v_buyer_id
     OR v_order_seller_id = v_buyer_id
     OR v_order_status NOT IN ('delivered','completed') THEN
    RAISE EXCEPTION 'A delivered or completed purchase is required to review this product'
      USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.plant_market_product_reviews(
    product_id, order_item_id, buyer_id, rating, review, status
  )
  VALUES(v_product_id, p_order_item_id, v_buyer_id, p_rating, btrim(p_review), 'published')
  RETURNING id INTO v_review_id;

  RETURN v_review_id;
END;
$function$;

REVOKE ALL ON FUNCTION public.submit_plant_market_product_review(uuid, integer, text)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_plant_market_product_review(uuid, integer, text)
  TO authenticated;

CREATE OR REPLACE FUNCTION public.get_my_plant_market_reviewed_order_items(p_order_item_ids uuid[])
RETURNS uuid[]
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth, pg_temp
AS $function$
DECLARE
  v_buyer_id uuid := auth.uid();
  v_reviewed uuid[];
BEGIN
  IF v_buyer_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;
  IF coalesce(cardinality(p_order_item_ids), 0) > 50 THEN
    RAISE EXCEPTION 'Too many order item references' USING ERRCODE = '22023';
  END IF;
  SELECT coalesce(array_agg(r.order_item_id), '{}'::uuid[])
    INTO v_reviewed
  FROM public.plant_market_product_reviews r
  WHERE r.buyer_id = v_buyer_id
    AND r.order_item_id = ANY(coalesce(p_order_item_ids, '{}'::uuid[]));
  RETURN v_reviewed;
END;
$function$;

REVOKE ALL ON FUNCTION public.get_my_plant_market_reviewed_order_items(uuid[])
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_plant_market_reviewed_order_items(uuid[])
  TO authenticated;

COMMENT ON TABLE public.plant_market_product_reviews IS
  'Public product reviews tied to a delivered or completed Plant Market order item; buyer and order identifiers are not exposed to public readers.';

COMMIT;
