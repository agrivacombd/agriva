-- Admin seller lifecycle controls: granular grants, suspension/reactivation and profile editing.
-- Every mutation is admin-only and writes its audit event in the same transaction.

ALTER TABLE public.user_module_grants
  DROP CONSTRAINT IF EXISTS user_module_grants_status_check;
ALTER TABLE public.user_module_grants
  ADD CONSTRAINT user_module_grants_status_check
  CHECK (status = ANY (ARRAY['active'::text, 'revoked'::text, 'expired'::text, 'suspended'::text]));

CREATE OR REPLACE FUNCTION public.admin_manage_seller_access(
  p_user_id uuid,
  p_module text,
  p_scope_id uuid DEFAULT NULL,
  p_action text DEFAULT 'update',
  p_permissions text[] DEFAULT NULL,
  p_reason text DEFAULT NULL,
  p_expires_at timestamptz DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public', 'auth', 'pg_temp'
AS $function$
DECLARE
  v_actor uuid := auth.uid();
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
  v_permissions text[];
  v_changed integer := 0;
  v_rows integer := 0;
  v_control_changed integer := 0;
  v_scope_type text := case when p_module = 'marketplace' then 'organization' else 'global' end;
  v_before text[];
BEGIN
  IF v_actor IS NULL OR NOT public.is_admin() THEN
    RAISE EXCEPTION 'Administrator access required' USING ERRCODE = '42501';
  END IF;
  IF p_user_id IS NULL OR p_module NOT IN ('plant_market', 'marketplace')
     OR p_action NOT IN ('update', 'suspend', 'reactivate', 'revoke') THEN
    RAISE EXCEPTION 'Invalid seller, module or action' USING ERRCODE = '22023';
  END IF;
  IF p_reason IS NULL OR char_length(btrim(p_reason)) < 10 OR char_length(btrim(p_reason)) > 500 THEN
    RAISE EXCEPTION 'A reason between 10 and 500 characters is required' USING ERRCODE = '22023';
  END IF;
  IF (p_module = 'marketplace' AND p_scope_id IS NULL)
     OR (p_module = 'plant_market' AND p_scope_id IS NOT NULL) THEN
    RAISE EXCEPTION 'Invalid seller module scope' USING ERRCODE = '22023';
  END IF;
  IF p_module = 'marketplace' AND NOT EXISTS (
    SELECT 1 FROM public.organizations o
    WHERE o.id = p_scope_id AND o.owner_id = p_user_id
  ) THEN
    RAISE EXCEPTION 'Marketplace organization does not belong to this seller' USING ERRCODE = '42501';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.user_module_grants g
    WHERE g.user_id = p_user_id AND g.module = p_module
      AND g.scope_type = CASE WHEN p_module = 'marketplace' THEN 'organization' ELSE 'global' END
      AND g.scope_id IS NOT DISTINCT FROM p_scope_id
  ) THEN
    RAISE EXCEPTION 'Seller access record not found' USING ERRCODE = 'P0002';
  END IF;

  SELECT coalesce(array_agg(DISTINCT g.permission ORDER BY g.permission), '{}'::text[])
  INTO v_before
  FROM public.user_module_grants g
  WHERE g.user_id = p_user_id AND g.module = p_module
    AND g.scope_id IS NOT DISTINCT FROM p_scope_id AND g.status = 'active';

  IF p_action = 'update' THEN
    SELECT coalesce(array_agg(DISTINCT requested.permission ORDER BY requested.permission), '{}'::text[])
    INTO v_permissions
    FROM unnest(coalesce(p_permissions, '{}'::text[])) AS requested(permission)
    WHERE requested.permission IN ('read', 'create', 'update');

    IF coalesce(cardinality(v_permissions), 0) <> coalesce(cardinality(p_permissions), 0) THEN
      RAISE EXCEPTION 'Only read, create and update permissions can be managed here' USING ERRCODE = '22023';
    END IF;
    IF p_expires_at IS NOT NULL AND p_expires_at <= now() THEN
      RAISE EXCEPTION 'Permission expiry must be in the future' USING ERRCODE = '22023';
    END IF;
    IF EXISTS (
      SELECT 1 FROM public.user_module_grants g
      WHERE g.user_id = p_user_id AND g.module = p_module
        AND g.scope_id IS NOT DISTINCT FROM p_scope_id AND g.status = 'suspended'
    ) OR EXISTS (
      SELECT 1 FROM public.admin_seller_access_controls c
      WHERE c.user_id = p_user_id AND c.module = p_module
        AND c.scope_type = v_scope_type AND c.scope_id IS NOT DISTINCT FROM p_scope_id
        AND c.suspended = true
    ) THEN
      RAISE EXCEPTION 'Reactivate this seller before editing individual permissions' USING ERRCODE = '55000';
    END IF;

    UPDATE public.user_module_grants g
    SET status = 'revoked', revoked_by = v_actor, revoked_at = now(), reason = v_reason
    WHERE g.user_id = p_user_id AND g.module = p_module
      AND g.scope_id IS NOT DISTINCT FROM p_scope_id
      AND g.status = 'active' AND NOT (g.permission = ANY(v_permissions));
    GET DIAGNOSTICS v_changed = ROW_COUNT;

    UPDATE public.user_module_grants g
    SET status = 'active', granted_by = v_actor, granted_at = now(),
        revoked_by = NULL, revoked_at = NULL, expires_at = p_expires_at, reason = v_reason
    WHERE g.user_id = p_user_id AND g.module = p_module
      AND g.scope_id IS NOT DISTINCT FROM p_scope_id
      AND g.permission = ANY(v_permissions) AND g.status IN ('revoked', 'expired');
    GET DIAGNOSTICS v_rows = ROW_COUNT;
    v_changed := v_changed + v_rows;

    UPDATE public.user_module_grants g
    SET expires_at = p_expires_at, reason = v_reason
    WHERE g.user_id = p_user_id AND g.module = p_module
      AND g.scope_id IS NOT DISTINCT FROM p_scope_id
      AND g.permission = ANY(v_permissions) AND g.status = 'active';
    GET DIAGNOSTICS v_rows = ROW_COUNT;
    v_changed := v_changed + v_rows;

    INSERT INTO public.user_module_grants(
      user_id, module, permission, scope_type, scope_id, granted_by, expires_at, reason
    )
    SELECT p_user_id, p_module, requested.permission,
      CASE WHEN p_module = 'marketplace' THEN 'organization' ELSE 'global' END,
      p_scope_id, v_actor, p_expires_at, v_reason
    FROM unnest(v_permissions) AS requested(permission)
    WHERE NOT EXISTS (
      SELECT 1 FROM public.user_module_grants existing
      WHERE existing.user_id = p_user_id AND existing.module = p_module
        AND existing.permission = requested.permission
        AND existing.scope_id IS NOT DISTINCT FROM p_scope_id
        AND existing.status = 'active'
    );
    GET DIAGNOSTICS v_rows = ROW_COUNT;
    v_changed := v_changed + v_rows;
  ELSIF p_action = 'suspend' THEN
    UPDATE public.user_module_grants
    SET status = 'suspended', reason = v_reason
    WHERE user_id = p_user_id AND module = p_module
      AND scope_id IS NOT DISTINCT FROM p_scope_id AND status = 'active';
    GET DIAGNOSTICS v_changed = ROW_COUNT;
    IF p_module = 'marketplace' THEN
      UPDATE public.organizations SET status = 'suspended', updated_at = now()
      WHERE id = p_scope_id AND owner_id = p_user_id;
    ELSE
      UPDATE public.gardener_profiles SET verification_status = 'suspended', updated_at = now()
      WHERE user_id = p_user_id;
    END IF;
  ELSIF p_action = 'reactivate' THEN
    UPDATE public.user_module_grants
    SET status = 'active', granted_by = v_actor, granted_at = now(),
        reason = v_reason
    WHERE user_id = p_user_id AND module = p_module
      AND scope_id IS NOT DISTINCT FROM p_scope_id AND status = 'suspended';
    GET DIAGNOSTICS v_changed = ROW_COUNT;
    IF p_module = 'marketplace' THEN
      UPDATE public.organizations SET status = 'verified', updated_at = now()
      WHERE id = p_scope_id AND owner_id = p_user_id;
    ELSE
      UPDATE public.gardener_profiles SET verification_status = 'verified', reviewed_by = v_actor, reviewed_at = now(), updated_at = now()
      WHERE user_id = p_user_id;
    END IF;
  ELSE
    UPDATE public.user_module_grants
    SET status = 'revoked', revoked_by = v_actor, revoked_at = now(), reason = v_reason
    WHERE user_id = p_user_id AND module = p_module
      AND scope_id IS NOT DISTINCT FROM p_scope_id AND status IN ('active', 'suspended');
    GET DIAGNOSTICS v_changed = ROW_COUNT;
  END IF;

  -- Keep the legacy access-control record in sync with grant status. The existing
  -- private.has_module_access() helper checks this table as well as user_module_grants.
  -- Without this write, a legacy suspension would survive a later reactivation.
  INSERT INTO public.admin_seller_access_controls(
    user_id, module, scope_type, scope_id, suspended, reason, changed_by, changed_at
  )
  VALUES (
    p_user_id, p_module, v_scope_type, p_scope_id,
    p_action = 'suspend', v_reason, v_actor, now()
  )
  ON CONFLICT (
    user_id, module, scope_type,
    (coalesce(scope_id, '00000000-0000-0000-0000-000000000000'::uuid))
  )
  DO UPDATE SET
    suspended = EXCLUDED.suspended,
    reason = EXCLUDED.reason,
    changed_by = EXCLUDED.changed_by,
    changed_at = now();
  GET DIAGNOSTICS v_control_changed = ROW_COUNT;

  IF v_changed < 1 AND v_control_changed < 1 AND p_action <> 'update' THEN
    RAISE EXCEPTION 'No permission records were changed' USING ERRCODE = 'P0002';
  END IF;

  INSERT INTO public.admin_audit_log(admin_id, action, entity_type, entity_id, metadata)
  VALUES (
    v_actor,
    CASE p_action
      WHEN 'update' THEN 'seller_access.permissions_updated'
      WHEN 'suspend' THEN 'seller_access.suspended'
      WHEN 'reactivate' THEN 'seller_access.reactivated'
      ELSE 'seller_access.revoked'
    END,
    'user_module_grant',
    p_user_id,
    jsonb_build_object(
      'module', p_module, 'scope_id', p_scope_id, 'action', p_action,
      'previous_active_permissions', to_jsonb(v_before),
      'requested_permissions', CASE WHEN p_action = 'update' THEN to_jsonb(v_permissions) ELSE 'null'::jsonb END,
      'expires_at', CASE WHEN p_action = 'update' THEN p_expires_at ELSE NULL END,
      'changed_rows', v_changed, 'reason', v_reason
    )
  );

  RETURN jsonb_build_object('user_id', p_user_id, 'module', p_module,
    'scope_id', p_scope_id, 'action', p_action, 'changed_rows', v_changed);
END;
$function$;

CREATE OR REPLACE FUNCTION public.admin_update_seller_profile(
  p_user_id uuid,
  p_full_name text,
  p_business_name text,
  p_business_address text,
  p_business_district text,
  p_trade_license_number text,
  p_trade_license_expiry date,
  p_organization_id uuid DEFAULT NULL,
  p_organization_name text DEFAULT NULL,
  p_organization_type text DEFAULT NULL,
  p_gardener_district text DEFAULT NULL,
  p_gardening_types text[] DEFAULT NULL,
  p_experience_note text DEFAULT NULL,
  p_reason text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public', 'auth', 'pg_temp'
AS $function$
DECLARE
  v_actor uuid := auth.uid();
  v_before jsonb;
  v_after jsonb;
  v_org_before jsonb;
  v_org_after jsonb;
  v_gardener_before jsonb;
  v_gardener_after jsonb;
BEGIN
  IF v_actor IS NULL OR NOT public.is_admin() THEN
    RAISE EXCEPTION 'Administrator access required' USING ERRCODE = '42501';
  END IF;
  IF p_user_id IS NULL OR char_length(btrim(coalesce(p_full_name, ''))) NOT BETWEEN 2 AND 120
     OR char_length(coalesce(p_business_name, '')) > 160
     OR char_length(coalesce(p_business_address, '')) > 300
     OR char_length(coalesce(p_business_district, '')) > 100
     OR char_length(coalesce(p_trade_license_number, '')) > 100
     OR char_length(coalesce(p_experience_note, '')) > 2000
     OR coalesce(cardinality(p_gardening_types), 0) > 30
     OR char_length(btrim(coalesce(p_reason, ''))) NOT BETWEEN 10 AND 500 THEN
    RAISE EXCEPTION 'Seller profile fields are invalid or exceed their limits' USING ERRCODE = '22023';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.user_module_grants g
    WHERE g.user_id = p_user_id AND g.module IN ('plant_market','marketplace')
  ) THEN
    RAISE EXCEPTION 'Seller account not found' USING ERRCODE = 'P0002';
  END IF;

  SELECT jsonb_build_object(
    'full_name', p.full_name,
    'business_name', p.business_name,
    'business_address', p.business_address,
    'business_district', p.business_district,
    'trade_license_number', p.trade_license_number,
    'trade_license_expiry', p.trade_license_expiry
  ) INTO v_before FROM public.profiles p WHERE p.id = p_user_id FOR UPDATE;
  IF v_before IS NULL THEN RAISE EXCEPTION 'Seller profile not found' USING ERRCODE = 'P0002'; END IF;

  UPDATE public.profiles
  SET full_name = btrim(p_full_name),
      business_name = nullif(btrim(coalesce(p_business_name, '')), ''),
      business_address = nullif(btrim(coalesce(p_business_address, '')), ''),
      business_district = nullif(btrim(coalesce(p_business_district, '')), ''),
      trade_license_number = nullif(btrim(coalesce(p_trade_license_number, '')), ''),
      trade_license_expiry = p_trade_license_expiry,
      updated_at = now()
  WHERE id = p_user_id
  RETURNING jsonb_build_object(
    'full_name', profiles.full_name,
    'business_name', profiles.business_name,
    'business_address', profiles.business_address,
    'business_district', profiles.business_district,
    'trade_license_number', profiles.trade_license_number,
    'trade_license_expiry', profiles.trade_license_expiry
  ) INTO v_after;

  IF p_organization_id IS NOT NULL THEN
    IF char_length(btrim(coalesce(p_organization_name, ''))) NOT BETWEEN 2 AND 180
       OR coalesce(p_organization_type, '') NOT IN ('company','shop','dealer','cooperative','farm_business','other') THEN
      RAISE EXCEPTION 'Marketplace organization name and type are required' USING ERRCODE = '22023';
    END IF;
    SELECT jsonb_build_object('name', o.name, 'organization_type', o.organization_type) INTO v_org_before FROM public.organizations o
    WHERE o.id = p_organization_id AND o.owner_id = p_user_id FOR UPDATE;
    IF v_org_before IS NULL THEN RAISE EXCEPTION 'Seller organization not found' USING ERRCODE = 'P0002'; END IF;
    UPDATE public.organizations
    SET name = btrim(p_organization_name), organization_type = p_organization_type, updated_at = now()
    WHERE id = p_organization_id AND owner_id = p_user_id
    RETURNING jsonb_build_object('name', organizations.name, 'organization_type', organizations.organization_type) INTO v_org_after;
  END IF;

  IF p_gardener_district IS NOT NULL OR p_gardening_types IS NOT NULL OR p_experience_note IS NOT NULL THEN
    SELECT jsonb_build_object('district', g.district, 'gardening_types', g.gardening_types, 'experience_note', g.experience_note) INTO v_gardener_before FROM public.gardener_profiles g WHERE g.user_id = p_user_id FOR UPDATE;
    UPDATE public.gardener_profiles
    SET district = nullif(btrim(coalesce(p_gardener_district, district)), ''),
        gardening_types = coalesce(p_gardening_types, gardening_types),
        experience_note = nullif(btrim(coalesce(p_experience_note, experience_note)), ''),
        updated_at = now()
    WHERE user_id = p_user_id
    RETURNING jsonb_build_object('district', gardener_profiles.district, 'gardening_types', gardener_profiles.gardening_types, 'experience_note', gardener_profiles.experience_note) INTO v_gardener_after;
  END IF;

  INSERT INTO public.admin_audit_log(admin_id, action, entity_type, entity_id, metadata)
  VALUES (
    v_actor, 'seller_profile.updated', 'profile', p_user_id,
    jsonb_build_object(
      'before', jsonb_build_object('profile', v_before, 'organization', v_org_before, 'gardener', v_gardener_before),
      'after', jsonb_build_object('profile', v_after, 'organization', v_org_after, 'gardener', v_gardener_after),
      'reason', btrim(p_reason)
    )
  );

  RETURN jsonb_build_object('user_id', p_user_id, 'profile_updated', true,
    'organization_updated', p_organization_id IS NOT NULL);
END;
$function$;

REVOKE ALL ON FUNCTION public.admin_manage_seller_access(uuid,text,uuid,text,text[],text,timestamptz) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_manage_seller_access(uuid,text,uuid,text,text[],text,timestamptz) TO authenticated;
REVOKE ALL ON FUNCTION public.admin_update_seller_profile(uuid,text,text,text,text,text,date,uuid,text,text,text,text[],text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_update_seller_profile(uuid,text,text,text,text,text,date,uuid,text,text,text,text[],text,text) TO authenticated;

COMMENT ON FUNCTION public.admin_manage_seller_access(uuid,text,uuid,text,text[],text,timestamptz) IS
  'Admin-only seller module permission editor and lifecycle control; all changes are audited.';
COMMENT ON FUNCTION public.admin_update_seller_profile(uuid,text,text,text,text,text,date,uuid,text,text,text,text[],text,text) IS
  'Admin-only seller profile and business organization editor; before/after changes are audited.';
