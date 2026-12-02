-- Plant Market seller approval is represented by user_module_grants.
-- Do not additionally require gardener_profiles: the seller onboarding approval
-- RPC grants read/create access but does not create that legacy identity row.
-- Keep authorization server-side and scoped to the authenticated seller.

DROP POLICY IF EXISTS plant_market_products_seller_insert ON public.plant_market_products;
CREATE POLICY plant_market_products_seller_insert ON public.plant_market_products
  FOR INSERT TO authenticated WITH CHECK (
    public.is_admin() OR (
      seller_id = (SELECT auth.uid())
      AND status = 'draft'
      AND public.has_module_access('plant_market','create','global',NULL::uuid)
    )
  );

DROP POLICY IF EXISTS plant_market_products_seller_update ON public.plant_market_products;
CREATE POLICY plant_market_products_seller_update ON public.plant_market_products
  FOR UPDATE TO authenticated
  USING (
    public.is_admin() OR (
      seller_id = (SELECT auth.uid())
      AND public.has_module_access('plant_market','update','global',NULL::uuid)
    )
  )
  WITH CHECK (
    public.is_admin() OR (
      seller_id = (SELECT auth.uid())
      AND public.has_module_access('plant_market','update','global',NULL::uuid)
    )
  );

CREATE OR REPLACE FUNCTION public.guard_plant_market_product_write()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public', 'pg_temp'
AS $function$
DECLARE
  v_admin boolean := auth.uid() IS NOT NULL AND public.is_admin();
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;

  -- A listing can only be activated by a seller who still has an active grant.
  IF NEW.status = 'active' AND (
    NOT EXISTS (
      SELECT 1 FROM public.user_module_grants g
      WHERE g.user_id = NEW.seller_id
        AND g.module = 'plant_market'
        AND g.permission = 'create'
        AND g.scope_type = 'global'
        AND g.scope_id IS NULL
        AND g.status = 'active'
        AND (g.expires_at IS NULL OR g.expires_at > now())
    )
    OR EXISTS (
      SELECT 1 FROM public.admin_seller_access_controls c
      WHERE c.user_id = NEW.seller_id
        AND c.module = 'plant_market'
        AND c.scope_type = 'global'
        AND c.scope_id IS NULL
        AND c.suspended = true
    )
  ) THEN
    RAISE EXCEPTION 'Active Plant Market create grant required'
      USING ERRCODE = '42501';
  END IF;

  IF v_admin THEN
    IF TG_OP = 'UPDATE' AND NEW.status IS DISTINCT FROM OLD.status THEN
      NEW.moderated_by := auth.uid();
      NEW.moderated_at := now();
      IF NEW.status = 'active' THEN
        NEW.moderation_note := NULL;
      END IF;
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.seller_id <> auth.uid() THEN
      RAISE EXCEPTION 'Cannot create a Plant Market listing for another seller' USING ERRCODE = '42501';
    END IF;
    IF NOT public.has_module_access('plant_market','create','global',NULL::uuid) THEN
      RAISE EXCEPTION 'Active Plant Market seller access required' USING ERRCODE = '42501';
    END IF;
    NEW.status := 'draft';
    NEW.moderation_note := NULL;
    NEW.moderated_by := NULL;
    NEW.moderated_at := NULL;
    RETURN NEW;
  END IF;

  IF OLD.seller_id <> auth.uid() OR NEW.seller_id <> OLD.seller_id THEN
    RAISE EXCEPTION 'Cannot modify another seller listing or transfer ownership' USING ERRCODE = '42501';
  END IF;
  IF NEW.status IS DISTINCT FROM OLD.status
     OR NEW.moderation_note IS DISTINCT FROM OLD.moderation_note
     OR NEW.moderated_by IS DISTINCT FROM OLD.moderated_by
     OR NEW.moderated_at IS DISTINCT FROM OLD.moderated_at THEN
    RAISE EXCEPTION 'Plant Market moderation fields are platform-controlled' USING ERRCODE = '42501';
  END IF;
  IF NOT public.has_module_access('plant_market','update','global',NULL::uuid) THEN
    RAISE EXCEPTION 'Active Plant Market update grant required' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$function$;
REVOKE ALL ON FUNCTION public.guard_plant_market_product_write() FROM PUBLIC, anon, authenticated;

-- Seller image uploads follow the same approved Plant Market create grant.
DROP POLICY IF EXISTS plant_product_images_insert_own ON storage.objects;
CREATE POLICY plant_product_images_insert_own ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (
    bucket_id = 'plant-product-images'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
    AND public.has_module_access('plant_market','create','global',NULL::uuid)
  );

COMMENT ON POLICY plant_market_products_seller_insert ON public.plant_market_products IS
  'Approved Plant Market create grant is the seller authorization source.';
COMMENT ON POLICY plant_product_images_insert_own ON storage.objects IS
  'Approved Plant Market create grant is the seller image upload authorization source.';
