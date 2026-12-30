-- Edible AGRIVA Black Rice is sold by weight at its regular listed price (৳250/kg).
-- Keep tier/package pricing only for Black Rice Seeds and Pakistani Basmati Seeds.
CREATE OR REPLACE FUNCTION public.marketplace_package_total_price(
  p_product_slug text,
  p_quantity integer,
  p_regular_unit_price numeric
)
RETURNS numeric
LANGUAGE plpgsql
IMMUTABLE
SET search_path TO 'pg_catalog', 'public', 'pg_temp'
AS $function$
BEGIN
  IF p_product_slug IN (
    'black-rice-seeds',
    'pakistani-basmati-seed'
  ) THEN
    IF p_quantity IS NULL OR p_quantity < 1 OR p_quantity > 100 THEN
      RAISE EXCEPTION 'Invalid package quantity';
    END IF;
    IF p_quantity = 1 THEN RETURN 350; END IF;
    IF p_quantity <= 4 THEN RETURN p_quantity * 325; END IF;
    IF p_quantity <= 9 THEN RETURN p_quantity * 310; END IF;
    RETURN p_quantity * 280;
  END IF;

  IF p_quantity IS NULL OR p_quantity < 1 OR p_regular_unit_price IS NULL OR p_regular_unit_price < 0 THEN
    RAISE EXCEPTION 'Invalid product quantity or price';
  END IF;
  RETURN round(p_regular_unit_price * p_quantity, 2);
END;
$function$;
