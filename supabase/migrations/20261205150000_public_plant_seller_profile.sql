-- Public seller pages may expose only a verification boolean for sellers
-- who currently have at least one active public Plant Market listing.
-- Gardener evidence, contact details, district and experience remain private.
CREATE OR REPLACE FUNCTION public.get_public_plant_seller_verified(p_seller_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $function$
  SELECT
    COALESCE((
      SELECT gp.verification_status = 'verified'
      FROM public.gardener_profiles gp
      WHERE gp.user_id = p_seller_id
    ), false)
    AND EXISTS (
      SELECT 1
      FROM public.plant_market_products p
      WHERE p.seller_id = p_seller_id
        AND p.status = 'active'
    );
$function$;

REVOKE ALL ON FUNCTION public.get_public_plant_seller_verified(uuid)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_public_plant_seller_verified(uuid)
  TO anon, authenticated;

COMMENT ON FUNCTION public.get_public_plant_seller_verified(uuid) IS
  'Returns only a boolean verification state for a seller with an active public Plant Market listing; never exposes gardener profile fields or evidence.';
