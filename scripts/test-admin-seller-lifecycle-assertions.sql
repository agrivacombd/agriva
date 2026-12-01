DO $$
DECLARE
  v_private text;
  v_public text;
  v_fn regprocedure;
  v_profile_fn regprocedure := 'public.admin_update_seller_profile(uuid,text,text,text,text,text,date,uuid,text,text,text,text[],text,text)'::regprocedure;
  v_profile_def text;
BEGIN
  SELECT pg_get_functiondef(v_profile_fn) INTO v_profile_def;
  IF position('to_jsonb(p)' in v_profile_def) > 0
     OR position('to_jsonb(profiles)' in v_profile_def) > 0
     OR position('to_jsonb(g)' in v_profile_def) > 0
     OR position('to_jsonb(gardener_profiles)' in v_profile_def) > 0 THEN
    RAISE EXCEPTION 'Seller profile audit must capture only explicitly edited fields, not full records';
  END IF;
  SELECT pg_get_functiondef('private.has_module_access(text,text,text,uuid)'::regprocedure) INTO v_private;
  SELECT pg_get_functiondef('public.has_module_access(text,text,text,uuid)'::regprocedure) INTO v_public;
  IF position('admin_seller_access_controls' in v_private)=0 OR position('suspended' in v_private)=0 THEN
    RAISE EXCEPTION 'Private module access function does not enforce seller suspension';
  END IF;
  IF position('private.has_module_access' in v_public)=0 THEN
    RAISE EXCEPTION 'Public module access wrapper was not preserved';
  END IF;
  FOREACH v_fn IN ARRAY ARRAY[
    'public.admin_manage_seller_access(uuid,text,uuid,text[],boolean,text)'::regprocedure,
    'public.admin_update_seller_organization(uuid,text,text,text)'::regprocedure
  ] LOOP
    IF has_function_privilege('anon',v_fn,'EXECUTE') THEN
      RAISE EXCEPTION 'anon unexpectedly can execute %',v_fn;
    END IF;
    IF NOT has_function_privilege('authenticated',v_fn,'EXECUTE') THEN
      RAISE EXCEPTION 'authenticated cannot execute admin RPC %',v_fn;
    END IF;
    IF NOT (SELECT prosecdef FROM pg_proc WHERE oid=v_fn) THEN
      RAISE EXCEPTION 'Admin RPC must be SECURITY DEFINER: %',v_fn;
    END IF;
  END LOOP;
  v_fn := 'public.admin_manage_seller_access(uuid,text,uuid,text,text[],text,timestamptz)'::regprocedure;
  IF position('admin_seller_access_controls' in pg_get_functiondef(v_fn)) = 0 THEN
    RAISE EXCEPTION 'New seller access RPC does not synchronize legacy suspension controls';
  END IF;
  IF position('p_expires_at' in pg_get_functiondef(v_fn)) = 0
     OR position('expires_at' in pg_get_functiondef(v_fn)) = 0 THEN
    RAISE EXCEPTION 'New seller access RPC does not support auditable permission expiry';
  END IF;
  IF has_function_privilege('anon', v_fn, 'EXECUTE') THEN
    RAISE EXCEPTION 'anon unexpectedly can execute the new seller access RPC';
  END IF;
  IF NOT has_function_privilege('authenticated', v_fn, 'EXECUTE') THEN
    RAISE EXCEPTION 'authenticated cannot execute the new seller access RPC';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname='public' AND tablename='admin_seller_access_controls'
      AND policyname='admin_seller_access_controls_admin_read'
  ) THEN
    RAISE EXCEPTION 'Admin-only seller access controls read policy missing';
  END IF;
END $$;
