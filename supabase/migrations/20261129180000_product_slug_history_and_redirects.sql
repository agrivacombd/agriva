-- Durable, non-reusable slug aliases for Marketplace and Plant Market.
-- This migration does not rewrite existing product URLs or product records.
CREATE TABLE IF NOT EXISTS public.product_slug_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  market text NOT NULL CHECK (market IN ('marketplace','plant_market')),
  product_id uuid NOT NULL,
  old_slug text NOT NULL,
  new_slug text NOT NULL,
  changed_at timestamptz NOT NULL DEFAULT now(),
  changed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  CONSTRAINT product_slug_history_old_slug_unique UNIQUE (market, old_slug),
  CONSTRAINT product_slug_history_slug_format CHECK (
    old_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND new_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
  ),
  CONSTRAINT product_slug_history_not_same CHECK (old_slug <> new_slug)
);
CREATE INDEX IF NOT EXISTS product_slug_history_product_idx
  ON public.product_slug_history(market, product_id, changed_at DESC);

ALTER TABLE public.product_slug_history ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public can resolve product slug history" ON public.product_slug_history;
CREATE POLICY "Public can resolve product slug history"
  ON public.product_slug_history FOR SELECT TO anon, authenticated USING (true);
REVOKE ALL ON public.product_slug_history FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.product_slug_history TO anon, authenticated;

-- Serialize slug writes per marketplace, so a concurrent INSERT cannot claim a
-- slug in the same transaction that another request is reserving as a redirect.
CREATE OR REPLACE FUNCTION public.record_product_slug_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  market_name text := TG_ARGV[0];
  actor uuid := auth.uid();
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended('product-slugs:' || market_name, 0));

  IF TG_OP = 'INSERT' THEN
    IF EXISTS (
      SELECT 1 FROM public.product_slug_history
      WHERE market = market_name AND old_slug = NEW.slug
    ) THEN
      RAISE EXCEPTION 'Requested product slug is reserved by a previous URL'
        USING ERRCODE = '23505';
    END IF;
    RETURN NEW;
  END IF;

  IF OLD.slug IS DISTINCT FROM NEW.slug THEN
    IF EXISTS (
      SELECT 1 FROM public.product_slug_history
      WHERE market = market_name AND old_slug = NEW.slug
    ) THEN
      RAISE EXCEPTION 'Requested product slug is reserved by a previous URL'
        USING ERRCODE = '23505';
    END IF;

    INSERT INTO public.product_slug_history(market, product_id, old_slug, new_slug, changed_by)
    VALUES (market_name, NEW.id, OLD.slug, NEW.slug, actor);

  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.record_product_slug_change() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS products_record_slug_change ON public.products;
CREATE TRIGGER products_record_slug_change
BEFORE INSERT OR UPDATE OF slug ON public.products
FOR EACH ROW EXECUTE FUNCTION public.record_product_slug_change('marketplace');

DROP TRIGGER IF EXISTS plant_market_products_record_slug_change ON public.plant_market_products;
CREATE TRIGGER plant_market_products_record_slug_change
BEFORE INSERT OR UPDATE OF slug ON public.plant_market_products
FOR EACH ROW EXECUTE FUNCTION public.record_product_slug_change('plant_market');

COMMENT ON TABLE public.product_slug_history IS
  'Publicly readable slug aliases used only to issue permanent redirects; writes are trigger-only.';
