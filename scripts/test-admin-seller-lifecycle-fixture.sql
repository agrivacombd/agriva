-- Synthetic schema additions required to validate the seller lifecycle migration.
-- Runs only in disposable local Supabase CI.
CREATE SCHEMA IF NOT EXISTS private;
ALTER TABLE public.user_module_grants
  ADD COLUMN IF NOT EXISTS permission text NOT NULL DEFAULT 'read',
  ADD COLUMN IF NOT EXISTS granted_by uuid,
  ADD COLUMN IF NOT EXISTS granted_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS expires_at timestamptz;
CREATE UNIQUE INDEX IF NOT EXISTS user_module_grants_unique_scope_idx
  ON public.user_module_grants(user_id,module,permission,scope_type,
    coalesce(scope_id,'00000000-0000-0000-0000-000000000000'::uuid));
ALTER TABLE public.organizations
  ADD COLUMN IF NOT EXISTS owner_id uuid,
  ADD COLUMN IF NOT EXISTS organization_type text NOT NULL DEFAULT 'company',
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();
CREATE OR REPLACE FUNCTION private.has_module_access(
  p_module text,p_permission text,p_scope_type text DEFAULT 'global',p_scope_id uuid DEFAULT NULL
) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO 'pg_catalog','public','pg_temp'
AS $function$
 SELECT auth.uid() IS NOT NULL AND EXISTS (
  SELECT 1 FROM public.user_module_grants g
  WHERE g.user_id=auth.uid() AND g.module=p_module AND g.permission=p_permission
   AND g.status='active' AND (g.expires_at IS NULL OR g.expires_at>now())
   AND ((g.scope_type='global' AND g.scope_id IS NULL)
    OR (p_scope_type IN ('organization','farm') AND g.scope_type=p_scope_type AND g.scope_id=p_scope_id))
 )
$function$;
CREATE OR REPLACE FUNCTION public.has_module_access(
  p_module text,p_permission text,p_scope_type text DEFAULT 'global',p_scope_id uuid DEFAULT NULL
) RETURNS boolean LANGUAGE sql STABLE
SET search_path TO 'pg_catalog','public','private','pg_temp'
AS $function$ SELECT private.has_module_access($1,$2,$3,$4) $function$;
GRANT USAGE ON SCHEMA private TO authenticated,service_role;
GRANT EXECUTE ON FUNCTION private.has_module_access(text,text,text,uuid) TO authenticated,service_role;
