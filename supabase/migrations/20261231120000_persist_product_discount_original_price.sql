-- Persist original prices for fixed-amount product discounts.
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS original_price numeric(12,2),
  ADD CONSTRAINT products_original_price_check
    CHECK (original_price IS NULL OR original_price > price) NOT VALID;
ALTER TABLE public.products VALIDATE CONSTRAINT products_original_price_check;

ALTER TABLE public.plant_market_products
  ADD COLUMN IF NOT EXISTS original_price numeric(12,2),
  ADD CONSTRAINT plant_market_products_original_price_check
    CHECK (original_price IS NULL OR original_price > price) NOT VALID;
ALTER TABLE public.plant_market_products VALIDATE CONSTRAINT plant_market_products_original_price_check;

COMMENT ON COLUMN public.products.original_price IS 'Original per-unit price before a fixed-amount discount; NULL when not discounted.';
COMMENT ON COLUMN public.plant_market_products.original_price IS 'Original per-unit price before a fixed-amount discount; NULL when not discounted.';
