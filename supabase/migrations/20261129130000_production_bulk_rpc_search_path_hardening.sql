-- Production rollout companion for the reviewed bulk RPC hardening.
-- This is a normal forward migration and is intentionally separate from the
-- candidate-only migration 20261129010000_admin_security_definer_search_path_hardening.sql.
-- The current production ACL state was inspected before authoring this migration:
-- anon has no EXECUTE; authenticated retains EXECUTE for all three RPCs.
-- Fail closed if any expected function signature is absent.
ALTER FUNCTION public.bulk_select_item_offer(uuid)
  SET search_path TO 'pg_catalog', 'public', 'pg_temp';

ALTER FUNCTION public.bulk_select_quote(uuid)
  SET search_path TO 'pg_catalog', 'public', 'pg_temp';

ALTER FUNCTION public.bulk_submit_multi_quote(uuid, jsonb, integer, text)
  SET search_path TO 'pg_catalog', 'public', 'pg_temp';

REVOKE ALL ON FUNCTION public.bulk_select_item_offer(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.bulk_select_item_offer(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.bulk_select_quote(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.bulk_select_quote(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.bulk_submit_multi_quote(uuid, jsonb, integer, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.bulk_submit_multi_quote(uuid, jsonb, integer, text) TO authenticated;
