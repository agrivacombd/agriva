-- Update the fixed package totals for edible Black Rice, Black Rice Seed and Pakistani Basmati Seed.
-- Package totals are enforced by this immutable function in direct COD and cart checkout.
BEGIN;

CREATE OR REPLACE FUNCTION public.marketplace_package_total_price(
  p_product_slug text,
  p_quantity integer,
  p_regular_unit_price numeric
) RETURNS numeric
LANGUAGE plpgsql IMMUTABLE
SET search_path = pg_catalog, public, pg_temp
AS $function$
BEGIN
  IF p_product_slug IN (
    'agriva-black-rice-kalo-chala-1-keji',
    'black-rice-seeds',
    'pakistani-basmati-seed'
  ) THEN
    CASE p_quantity
      WHEN 1 THEN RETURN 350;
      WHEN 2 THEN RETURN 650;
      WHEN 5 THEN RETURN 1550;
      WHEN 10 THEN RETURN 2800;
      ELSE RAISE EXCEPTION 'Unsupported package quantity for this product';
    END CASE;
  END IF;

  IF p_quantity IS NULL OR p_quantity < 1 OR p_regular_unit_price IS NULL OR p_regular_unit_price < 0 THEN
    RAISE EXCEPTION 'Invalid product quantity or price';
  END IF;
  RETURN round(p_regular_unit_price * p_quantity, 2);
END;
$function$;

-- Keep the catalogue's "from" price aligned with the 1 kg package.
UPDATE public.products
SET price = 350, updated_at = now()
WHERE slug IN (
  'agriva-black-rice-kalo-chala-1-keji',
  'black-rice-seeds',
  'pakistani-basmati-seed'
)
  AND marketplace_channel = 'marketplace';

-- Reconcile supported package quantities already in active carts.
UPDATE public.cart_items AS ci
SET unit_price = round(
  public.marketplace_package_total_price(p.slug, ci.quantity, p.price) / ci.quantity,
  2
), updated_at = now()
FROM public.products AS p
JOIN public.carts AS c ON c.id = ci.cart_id
WHERE p.id = ci.product_id
  AND p.slug IN (
    'agriva-black-rice-kalo-chala-1-keji',
    'black-rice-seeds',
    'pakistani-basmati-seed'
  )
  AND c.status = 'active'
  AND ci.quantity IN (1, 2, 5, 10);

COMMIT;
