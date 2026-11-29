-- Organization-scoped Marketplace catalogue and order authorization.
-- Additive: preserves farmer_id as the legacy seller/owner attribution and
-- snapshots organization_id on orders so historical order access is stable.

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS organization_id uuid
    REFERENCES public.organizations(id) ON DELETE RESTRICT,
  ADD COLUMN IF NOT EXISTS created_by uuid
    REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT auth.uid();

UPDATE public.products p
SET created_by = COALESCE(p.created_by, p.farmer_id)
WHERE p.created_by IS NULL;

-- Associate existing Marketplace listings only when the seller has exactly
-- one verified organization. Ambiguous ownership is intentionally not guessed.
UPDATE public.products p
SET organization_id = o.id
FROM public.organizations o
WHERE p.organization_id IS NULL
  AND p.marketplace_channel = 'marketplace'
  AND p.farmer_id = o.owner_id
  AND o.status = 'verified'
  AND (
    SELECT count(*)
    FROM public.organizations o2
    WHERE o2.owner_id = p.farmer_id
      AND o2.status = 'verified'
  ) = 1;

CREATE INDEX IF NOT EXISTS products_organization_channel_created_idx
  ON public.products (organization_id, marketplace_channel, created_at DESC)
  WHERE organization_id IS NOT NULL;

ALTER TABLE public.marketplace_orders
  ADD COLUMN IF NOT EXISTS organization_id uuid
    REFERENCES public.organizations(id) ON DELETE RESTRICT;

UPDATE public.marketplace_orders o
SET organization_id = p.organization_id
FROM public.products p
WHERE p.id = o.product_id
  AND o.organization_id IS NULL
  AND p.organization_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS marketplace_orders_organization_created_idx
  ON public.marketplace_orders (organization_id, created_at DESC)
  WHERE organization_id IS NOT NULL;

-- The owner must hold the approved Marketplace read + create grants for this
-- verified organization. Staff permissions are derived from an owner-assigned
-- active organization_members.member_role, never from profile/user metadata.
CREATE OR REPLACE FUNCTION public.can_manage_organization_marketplace(
  p_organization_id uuid,
  p_permission text
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth, pg_temp
AS $function$
  SELECT
    auth.uid() IS NOT NULL
    AND p_permission IN (
      'read', 'create', 'update', 'delete',
      'manage_catalog', 'manage_orders', 'manage_inventory',
      'manage_members', 'manage_finance'
    )
    AND EXISTS (
      SELECT 1
      FROM public.organizations o
      WHERE o.id = p_organization_id
        AND o.status = 'verified'
        AND EXISTS (
          SELECT 1
          FROM public.user_module_grants g
          WHERE g.user_id = o.owner_id
            AND g.module = 'marketplace'
            AND g.permission = 'read'
            AND g.scope_type = 'organization'
            AND g.scope_id = o.id
            AND g.status = 'active'
            AND (g.expires_at IS NULL OR g.expires_at > now())
        )
        AND EXISTS (
          SELECT 1
          FROM public.user_module_grants g
          WHERE g.user_id = o.owner_id
            AND g.module = 'marketplace'
            AND g.permission = 'create'
            AND g.scope_type = 'organization'
            AND g.scope_id = o.id
            AND g.status = 'active'
            AND (g.expires_at IS NULL OR g.expires_at > now())
        )
        AND (
          o.owner_id = auth.uid()
          OR EXISTS (
            SELECT 1
            FROM public.organization_members m
            WHERE m.organization_id = o.id
              AND m.user_id = auth.uid()
              AND m.status = 'active'
              AND CASE p_permission
                WHEN 'read' THEN true
                WHEN 'create' THEN m.member_role IN ('manager', 'catalog_manager')
                WHEN 'update' THEN m.member_role IN ('manager', 'catalog_manager')
                WHEN 'manage_catalog' THEN m.member_role IN ('manager', 'catalog_manager')
                WHEN 'manage_inventory' THEN m.member_role IN ('manager', 'catalog_manager')
                WHEN 'manage_orders' THEN m.member_role IN ('manager', 'order_manager')
                WHEN 'manage_finance' THEN m.member_role IN ('manager', 'accountant')
                WHEN 'delete' THEN m.member_role = 'manager'
                WHEN 'manage_members' THEN false
                ELSE false
              END
          )
        )
    );
$function$;

REVOKE ALL ON FUNCTION public.can_manage_organization_marketplace(uuid, text)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_manage_organization_marketplace(uuid, text)
  TO anon, authenticated;

-- Organization identity is assigned from the product at checkout, not trusted
-- from client input, and cannot be changed after the order is created.
CREATE OR REPLACE FUNCTION public.sync_marketplace_order_organization()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth, pg_temp
AS $function$
DECLARE
  v_organization_id uuid;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW.product_id IS DISTINCT FROM OLD.product_id
       OR NEW.organization_id IS DISTINCT FROM OLD.organization_id THEN
      RAISE EXCEPTION 'Marketplace order product and organization scope are immutable'
        USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
  END IF;

  SELECT p.organization_id
    INTO v_organization_id
  FROM public.products p
  WHERE p.id = NEW.product_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Marketplace product not found' USING ERRCODE = 'P0002';
  END IF;

  IF NEW.organization_id IS NOT NULL
     AND NEW.organization_id IS DISTINCT FROM v_organization_id THEN
    RAISE EXCEPTION 'Invalid Marketplace organization scope' USING ERRCODE = '42501';
  END IF;

  NEW.organization_id := v_organization_id;
  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS marketplace_orders_organization_scope ON public.marketplace_orders;
CREATE TRIGGER marketplace_orders_organization_scope
BEFORE INSERT OR UPDATE OF product_id, organization_id
ON public.marketplace_orders
FOR EACH ROW
EXECUTE FUNCTION public.sync_marketplace_order_organization();

-- Keep the moderation boundary intact while allowing authorized organization
-- staff to create/edit drafts under the verified organization's owner identity.
CREATE OR REPLACE FUNCTION public.enforce_seller_product_moderation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth, pg_temp
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_is_platform_admin boolean := auth.uid() IS NOT NULL AND (
    public.has_platform_admin_access()
    OR EXISTS (
      SELECT 1 FROM public.user_role_memberships m
      WHERE m.user_id = auth.uid() AND m.role IN ('admin', 'super_admin')
    )
  );
  v_can_moderate boolean := auth.uid() IS NOT NULL AND public.has_product_moderation_permission();
  v_is_seller boolean := EXISTS (
    SELECT 1 FROM public.user_role_memberships m
    WHERE m.user_id = auth.uid() AND m.role IN ('farmer', 'seller', 'organization')
  ) OR EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = auth.uid() AND p.role = 'farmer'
  );
  v_organization_owner uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;

  IF v_is_platform_admin THEN
    IF TG_OP = 'UPDATE' AND NEW.status IS DISTINCT FROM OLD.status THEN
      IF NEW.status = 'active' THEN
        NEW.moderation_status := 'approved';
        NEW.moderation_reason := NULL;
        NEW.moderated_by := v_uid;
        NEW.moderated_at := now();
      ELSIF NEW.status = 'draft' AND OLD.status = 'active'
         AND NEW.moderation_status IS NOT DISTINCT FROM OLD.moderation_status THEN
        NEW.moderation_status := 'pending';
        NEW.moderated_by := v_uid;
        NEW.moderated_at := now();
      END IF;
    END IF;
    RETURN NEW;
  END IF;

  IF v_can_moderate AND TG_OP = 'UPDATE' AND OLD.farmer_id <> v_uid THEN
    IF (to_jsonb(NEW) - ARRAY[
      'status', 'moderation_status', 'moderation_reason', 'moderated_by',
      'moderated_at', 'updated_at'
    ]) IS DISTINCT FROM (to_jsonb(OLD) - ARRAY[
      'status', 'moderation_status', 'moderation_reason', 'moderated_by',
      'moderated_at', 'updated_at'
    ]) THEN
      RAISE EXCEPTION 'Product moderators may only change moderation fields' USING ERRCODE = '42501';
    END IF;
    IF NEW.moderated_by IS DISTINCT FROM v_uid OR NEW.moderated_at IS NULL THEN
      RAISE EXCEPTION 'Moderation attribution is required' USING ERRCODE = '42501';
    END IF;
    IF NEW.moderation_status = 'approved' THEN
      IF NEW.status <> 'active' OR NEW.moderation_reason IS NOT NULL THEN
        RAISE EXCEPTION 'Approved listings must be active and have no review reason' USING ERRCODE = '22023';
      END IF;
    ELSIF NEW.moderation_status IN ('rejected', 'changes_requested') THEN
      IF NEW.status <> 'draft'
         OR char_length(btrim(COALESCE(NEW.moderation_reason, ''))) < 3
         OR char_length(NEW.moderation_reason) > 1000 THEN
        RAISE EXCEPTION 'Rejected or returned listings require a draft state and a valid reason' USING ERRCODE = '22023';
      END IF;
    ELSE
      RAISE EXCEPTION 'Invalid moderation transition' USING ERRCODE = '22023';
    END IF;
    INSERT INTO public.admin_audit_log(admin_id, action, entity_type, entity_id, metadata)
    VALUES (
      v_uid,
      'product.moderation.' || NEW.moderation_status,
      'product',
      NEW.id,
      jsonb_build_object('decision', NEW.moderation_status, 'reason', NEW.moderation_reason, 'seller_id', NEW.farmer_id)
    );
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.organization_id IS NOT NULL THEN
      IF NOT public.can_manage_organization_marketplace(NEW.organization_id, 'manage_catalog') THEN
        RAISE EXCEPTION 'Verified organization catalog permission required' USING ERRCODE = '42501';
      END IF;
      SELECT owner_id INTO v_organization_owner
      FROM public.organizations WHERE id = NEW.organization_id AND status = 'verified';
      IF v_organization_owner IS NULL OR NEW.farmer_id IS DISTINCT FROM v_organization_owner THEN
        RAISE EXCEPTION 'Organization listing owner does not match verified organization' USING ERRCODE = '42501';
      END IF;
      IF NEW.created_by IS DISTINCT FROM v_uid THEN
        RAISE EXCEPTION 'Listing creator must be the authenticated organization member' USING ERRCODE = '42501';
      END IF;
    ELSE
      IF NOT v_is_seller OR NEW.farmer_id IS DISTINCT FROM v_uid THEN
        RAISE EXCEPTION 'Seller or farmer role required for personal listings' USING ERRCODE = '42501';
      END IF;
      NEW.created_by := COALESCE(NEW.created_by, v_uid);
      IF NEW.created_by IS DISTINCT FROM v_uid THEN
        RAISE EXCEPTION 'Listing creator must be the authenticated seller' USING ERRCODE = '42501';
      END IF;
    END IF;

    NEW.status := 'draft'::public.product_status;
    NEW.reseller_commission_percent := 0;
    NEW.moderation_status := 'pending';
    NEW.moderation_reason := NULL;
    NEW.moderated_by := NULL;
    NEW.moderated_at := NULL;
    RETURN NEW;
  END IF;

  IF OLD.organization_id IS NOT NULL THEN
    IF NEW.organization_id IS DISTINCT FROM OLD.organization_id
       OR NEW.farmer_id IS DISTINCT FROM OLD.farmer_id
       OR NEW.created_by IS DISTINCT FROM OLD.created_by THEN
      RAISE EXCEPTION 'Organization product ownership and creator are immutable' USING ERRCODE = '42501';
    END IF;
    IF NOT public.can_manage_organization_marketplace(OLD.organization_id, 'manage_catalog') THEN
      RAISE EXCEPTION 'Organization catalog permission required' USING ERRCODE = '42501';
    END IF;
  ELSE
    IF OLD.farmer_id IS DISTINCT FROM v_uid
       OR NEW.farmer_id IS DISTINCT FROM OLD.farmer_id
       OR NEW.organization_id IS NOT NULL
       OR NEW.created_by IS DISTINCT FROM OLD.created_by THEN
      RAISE EXCEPTION 'Cannot modify another seller listing or transfer ownership' USING ERRCODE = '42501';
    END IF;
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status THEN
    RAISE EXCEPTION 'Listing status changes require moderation' USING ERRCODE = '42501';
  END IF;
  IF NEW.reseller_commission_percent IS DISTINCT FROM OLD.reseller_commission_percent THEN
    RAISE EXCEPTION 'Commission changes require platform administration' USING ERRCODE = '42501';
  END IF;
  IF NEW.moderation_status IS DISTINCT FROM OLD.moderation_status
     OR NEW.moderation_reason IS DISTINCT FROM OLD.moderation_reason
     OR NEW.moderated_by IS DISTINCT FROM OLD.moderated_by
     OR NEW.moderated_at IS DISTINCT FROM OLD.moderated_at THEN
    RAISE EXCEPTION 'Moderation fields are platform-controlled' USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$function$;

-- Product RLS: public active catalogue remains public; drafts and management
-- are limited to the individual seller or authorized members of this org.
DROP POLICY IF EXISTS "products_public_active" ON public.products;
CREATE POLICY "products_public_active"
ON public.products FOR SELECT
USING (
  (
    status = 'active'
    AND (
      organization_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.organizations o
        WHERE o.id = organization_id AND o.status = 'verified'
      )
    )
  )
  OR farmer_id = (SELECT auth.uid())
  OR (
    organization_id IS NOT NULL
    AND public.can_manage_organization_marketplace(organization_id, 'read')
  )
  OR public.is_admin()
);

DROP POLICY IF EXISTS "products_seller_insert" ON public.products;
CREATE POLICY "products_seller_insert"
ON public.products FOR INSERT TO authenticated
WITH CHECK (
  (
    organization_id IS NOT NULL
    AND public.can_manage_organization_marketplace(organization_id, 'manage_catalog')
    AND farmer_id = (
      SELECT o.owner_id FROM public.organizations o
      WHERE o.id = organization_id AND o.status = 'verified'
    )
    AND created_by = (SELECT auth.uid())
  )
  OR (
    organization_id IS NULL
    AND farmer_id = (SELECT auth.uid())
    AND (
      EXISTS (
        SELECT 1 FROM public.user_role_memberships m
        WHERE m.user_id = (SELECT auth.uid())
          AND m.role IN ('farmer', 'seller', 'organization')
      )
      OR EXISTS (
        SELECT 1 FROM public.profiles p
        WHERE p.id = (SELECT auth.uid()) AND p.role = 'farmer'
      )
    )
  )
);

DROP POLICY IF EXISTS "products_farmer_update" ON public.products;
CREATE POLICY "products_farmer_update"
ON public.products FOR UPDATE TO authenticated
USING (
  (organization_id IS NOT NULL AND public.can_manage_organization_marketplace(organization_id, 'manage_catalog'))
  OR (organization_id IS NULL AND farmer_id = (SELECT auth.uid()))
  OR public.is_admin()
)
WITH CHECK (
  (organization_id IS NOT NULL AND public.can_manage_organization_marketplace(organization_id, 'manage_catalog'))
  OR (organization_id IS NULL AND farmer_id = (SELECT auth.uid()))
  OR public.is_admin()
);

DROP POLICY IF EXISTS "products_farmer_delete" ON public.products;
CREATE POLICY "products_farmer_delete"
ON public.products FOR DELETE TO authenticated
USING (
  (organization_id IS NOT NULL AND public.can_manage_organization_marketplace(organization_id, 'delete'))
  OR (organization_id IS NULL AND farmer_id = (SELECT auth.uid()))
  OR public.is_admin()
);

-- Staff image uploads remain actor-scoped: each member may upload only into
-- their own UUID folder, and only active catalog-capable organization members
-- gain the organization pathway.
DROP POLICY IF EXISTS "Sellers can upload own product images" ON storage.objects;
CREATE POLICY "Sellers can upload own product images"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'product-images'
  AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  AND (
    EXISTS (
      SELECT 1 FROM public.user_role_memberships m
      WHERE m.user_id = (SELECT auth.uid())
        AND m.role IN ('farmer', 'seller', 'organization')
    )
    OR EXISTS (
      SELECT 1 FROM public.organization_members m
      WHERE m.user_id = (SELECT auth.uid())
        AND m.status = 'active'
        AND public.can_manage_organization_marketplace(m.organization_id, 'manage_catalog')
    )
  )
);

-- Buyer, farmer, reseller and Admin access is preserved. Organization orders
-- are visible only to members whose role grants order-management access.
DROP POLICY IF EXISTS "marketplace_orders_parties_read" ON public.marketplace_orders;
CREATE POLICY "marketplace_orders_parties_read"
ON public.marketplace_orders FOR SELECT TO authenticated
USING (
  buyer_id = (SELECT auth.uid())
  OR farmer_id = (SELECT auth.uid())
  OR reseller_id = (SELECT auth.uid())
  OR (
    organization_id IS NOT NULL
    AND public.can_manage_organization_marketplace(organization_id, 'manage_orders')
  )
  OR public.is_admin()
);

-- Extend the existing state machine without changing its Buyer/Admin rules.
-- Org manager/order_manager roles may advance fulfillment; they cannot cancel,
-- refund, alter payment state, or restock inventory.
CREATE OR REPLACE FUNCTION public.set_marketplace_order_status(
  p_order_id uuid,
  p_status text
)
RETURNS public.marketplace_orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth, pg_temp
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_is_admin boolean;
  v_order public.marketplace_orders;
  v_old_status text;
  v_allowed boolean := false;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;
  IF p_order_id IS NULL OR p_status IS NULL THEN
    RAISE EXCEPTION 'Order id and status are required' USING ERRCODE = '22023';
  END IF;
  IF p_status NOT IN ('pending', 'processing', 'shipped', 'delivered', 'completed', 'cancelled', 'refunded') THEN
    RAISE EXCEPTION 'Invalid order status' USING ERRCODE = '22023';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = v_uid AND p.role = 'admin'::public.user_role
  ) INTO v_is_admin;

  SELECT * INTO v_order
  FROM public.marketplace_orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found' USING ERRCODE = 'P0002';
  END IF;
  v_old_status := v_order.status;

  IF v_old_status = p_status THEN
    IF NOT v_is_admin
       AND v_order.buyer_id IS DISTINCT FROM v_uid
       AND NOT (
         v_order.organization_id IS NOT NULL
         AND public.can_manage_organization_marketplace(v_order.organization_id, 'manage_orders')
       )
       AND NOT (v_order.organization_id IS NULL AND v_order.farmer_id = v_uid) THEN
      RAISE EXCEPTION 'Not authorized' USING ERRCODE = '42501';
    END IF;
    RETURN v_order;
  END IF;

  IF v_is_admin THEN
    v_allowed :=
      (v_old_status = 'pending' AND p_status IN ('processing', 'cancelled')) OR
      (v_old_status = 'processing' AND p_status IN ('shipped', 'cancelled')) OR
      (v_old_status = 'shipped' AND p_status IN ('delivered', 'cancelled')) OR
      (v_old_status = 'delivered' AND p_status IN ('completed', 'refunded')) OR
      (v_old_status = 'completed' AND p_status = 'refunded');
  ELSIF v_order.organization_id IS NOT NULL
        AND public.can_manage_organization_marketplace(v_order.organization_id, 'manage_orders') THEN
    v_allowed :=
      (v_old_status = 'pending' AND p_status = 'processing') OR
      (v_old_status = 'processing' AND p_status = 'shipped') OR
      (v_old_status = 'shipped' AND p_status = 'delivered') OR
      (v_old_status = 'delivered' AND p_status = 'completed');
  ELSIF v_order.organization_id IS NULL AND v_order.farmer_id = v_uid THEN
    v_allowed :=
      (v_old_status = 'pending' AND p_status = 'processing') OR
      (v_old_status = 'processing' AND p_status = 'shipped') OR
      (v_old_status = 'shipped' AND p_status = 'delivered') OR
      (v_old_status = 'delivered' AND p_status = 'completed');
  ELSIF v_order.buyer_id = v_uid THEN
    v_allowed := v_old_status IN ('pending', 'processing') AND p_status = 'cancelled';
  ELSE
    RAISE EXCEPTION 'Not authorized' USING ERRCODE = '42501';
  END IF;

  IF NOT v_allowed THEN
    RAISE EXCEPTION 'Invalid order status transition: % -> %', v_old_status, p_status
      USING ERRCODE = '22023';
  END IF;

  IF p_status = 'cancelled' AND v_old_status IN ('pending', 'processing') THEN
    UPDATE public.products
    SET stock = stock + v_order.quantity, updated_at = now()
    WHERE id = v_order.product_id;
  END IF;

  IF p_status IN ('cancelled', 'refunded') THEN
    UPDATE public.reseller_commissions
    SET status = 'reversed', updated_at = now()
    WHERE order_id = v_order.id AND status IN ('pending', 'approved');
  ELSIF p_status IN ('delivered', 'completed') THEN
    UPDATE public.reseller_commissions
    SET status = 'approved', updated_at = now()
    WHERE order_id = v_order.id AND status = 'pending';
  END IF;

  UPDATE public.marketplace_orders
  SET status = p_status,
      updated_at = now(),
      shipped_at = CASE WHEN p_status = 'shipped' THEN coalesce(shipped_at, now()) ELSE shipped_at END,
      delivered_at = CASE WHEN p_status IN ('delivered', 'completed') THEN coalesce(delivered_at, now()) ELSE delivered_at END
  WHERE id = v_order.id
  RETURNING * INTO v_order;

  RETURN v_order;
END;
$function$;

REVOKE ALL ON FUNCTION public.set_marketplace_order_status(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_marketplace_order_status(uuid, text) TO authenticated, service_role;

COMMENT ON COLUMN public.products.organization_id IS
  'Verified organization that owns this Marketplace listing; NULL preserves legacy individual Farmer/Seller listings.';
COMMENT ON COLUMN public.products.created_by IS
  'Authenticated user who created the listing; may be an active organization staff member.';
COMMENT ON COLUMN public.marketplace_orders.organization_id IS
  'Immutable organization scope copied from the purchased product at checkout.';
