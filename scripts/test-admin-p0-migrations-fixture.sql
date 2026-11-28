-- Synthetic schema fixture for isolated validation of Admin P0 migrations.
-- Runs only in the disposable local Supabase CI database.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY,
  role text NOT NULL
);
-- Minimal authenticated Admin article catalogue fixture for route-level QA.
-- Mirrors the read contract used by /admin/articles without importing unrelated
-- editorial-generation dependencies into this isolated migration fixture.
CREATE TABLE IF NOT EXISTS public.content_drafts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  content_type text NOT NULL DEFAULT 'article',
  title text,
  primary_keyword text,
  status text NOT NULL DEFAULT 'draft',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  slug text,
  meta_title text,
  meta_description text,
  deleted_at timestamptz
);
ALTER TABLE public.content_drafts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS ci_admin_content_drafts_read ON public.content_drafts;
CREATE POLICY ci_admin_content_drafts_read ON public.content_drafts
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = auth.uid() AND p.role = 'admin'
  ));
GRANT SELECT ON public.content_drafts TO authenticated;
INSERT INTO public.content_drafts (
  id, content_type, title, primary_keyword, status, slug, meta_title, meta_description
) VALUES (
  'a2200000-0000-4000-8000-000000000001',
  'article',
  'Synthetic Admin QA article',
  'agriva test article',
  'draft',
  'synthetic-admin-qa-article',
  'Synthetic AGRIVA Admin QA article title',
  'A synthetic article record used only to validate the authenticated Admin article catalogue in isolated CI.'
)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.admin_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid NOT NULL,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.admin_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role_key text UNIQUE NOT NULL
);
CREATE TABLE IF NOT EXISTS public.admin_role_permissions (
  role_id uuid NOT NULL REFERENCES public.admin_roles(id),
  capability text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (role_id, capability)
);
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'pg_catalog','public','pg_temp'
AS $$ SELECT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin') $$;
CREATE OR REPLACE FUNCTION public.bulk_is_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'pg_catalog','public','pg_temp'
AS $$ SELECT public.is_admin() $$;
CREATE OR REPLACE FUNCTION public.has_admin_permission(p_capability text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'pg_catalog','public','pg_temp'
AS $function$ SELECT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin') AND p_capability IN ('payments.reconcile','seller_access.revoke','seller_access.read','payments.read','roles.grant') $function$;
CREATE OR REPLACE FUNCTION public.rls_auto_enable()
RETURNS event_trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog'
AS $$ BEGIN NULL; END; $$;

CREATE TABLE IF NOT EXISTS public.marketplace_checkouts (
  id uuid PRIMARY KEY,
  payment_method text NOT NULL,
  payment_status text NOT NULL,
  total_amount numeric(12,2) NOT NULL,
  collection_status text NOT NULL DEFAULT 'pending',
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.cod_collection_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  checkout_id uuid NOT NULL,
  expected_amount numeric(12,2) NOT NULL,
  collected_amount numeric(12,2) NOT NULL,
  cumulative_collected numeric(12,2) NOT NULL,
  discrepancy_amount numeric(12,2) NOT NULL,
  note text,
  collected_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.marketplace_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  checkout_id uuid NOT NULL,
  payment_status text NOT NULL,
  paid_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.user_module_grants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  module text NOT NULL,
  status text NOT NULL,
  revoked_by uuid,
  revoked_at timestamptz,
  reason text,
  scope_type text NOT NULL,
  scope_id uuid
);
CREATE TABLE IF NOT EXISTS public.organizations (
  id uuid PRIMARY KEY,
  name text NOT NULL DEFAULT 'Synthetic organization'
);
CREATE TABLE IF NOT EXISTS public.module_access_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  module text NOT NULL,
  status text NOT NULL,
  organization_id uuid REFERENCES public.organizations(id),
  review_note text,
  reviewed_by uuid,
  reviewed_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.green_exchange_listings (
  id uuid PRIMARY KEY,
  moderation_status text NOT NULL
);
CREATE TABLE IF NOT EXISTS public.products (
  id uuid PRIMARY KEY,
  marketplace_channel text NOT NULL,
  shipping_class text,
  shipping_weight_grams integer,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE OR REPLACE FUNCTION public.admin_create_agri_product(p_product jsonb)
RETURNS public.products
LANGUAGE sql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$ SELECT NULL::public.products $function$;
CREATE OR REPLACE FUNCTION public.bulk_create_multi_request(
  p_buyer_type text, p_visibility text, p_district text, p_upazila text, p_items jsonb
)
RETURNS uuid
LANGUAGE sql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$ SELECT NULL::uuid $function$;

CREATE TABLE IF NOT EXISTS public.bulk_requests (
  id uuid PRIMARY KEY,
  buyer_id uuid NOT NULL,
  buyer_type text NOT NULL,
  visibility text NOT NULL,
  status text NOT NULL,
  product_name text NOT NULL,
  specification text NOT NULL DEFAULT '',
  quantity numeric NOT NULL,
  unit text NOT NULL,
  district text NOT NULL,
  upazila text NOT NULL,
  desired_date date,
  quote_deadline timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.bulk_requests ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();
CREATE TABLE IF NOT EXISTS public.bulk_request_items (
  id uuid PRIMARY KEY,
  request_id uuid NOT NULL REFERENCES public.bulk_requests(id),
  product_name text NOT NULL DEFAULT 'Crop'
);
CREATE TABLE IF NOT EXISTS public.bulk_public_listings (
  id uuid PRIMARY KEY,
  product_name text NOT NULL,
  quantity numeric NOT NULL,
  unit text NOT NULL,
  district text NOT NULL,
  upazila text NOT NULL,
  desired_date date,
  quote_deadline timestamptz,
  created_at timestamptz NOT NULL,
  item_count integer NOT NULL
);
CREATE TABLE IF NOT EXISTS public.bulk_wholesalers (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id),
  status text NOT NULL,
  display_name text NOT NULL DEFAULT '',
  verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.bulk_invitations (
  id uuid PRIMARY KEY,
  request_id uuid NOT NULL REFERENCES public.bulk_requests(id),
  wholesaler_id uuid NOT NULL REFERENCES public.bulk_wholesalers(user_id),
  revoked_at timestamptz
);
CREATE TABLE IF NOT EXISTS public.bulk_quotes (
  id uuid PRIMARY KEY,
  request_id uuid NOT NULL REFERENCES public.bulk_requests(id),
  wholesaler_id uuid NOT NULL REFERENCES public.bulk_wholesalers(user_id),
  unit_price numeric NOT NULL,
  shipping_fee numeric NOT NULL,
  extra_fee numeric NOT NULL,
  lead_days integer NOT NULL,
  details text NOT NULL,
  expires_at timestamptz NOT NULL,
  status text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.bulk_selections (
  request_id uuid PRIMARY KEY REFERENCES public.bulk_requests(id),
  quote_id uuid NOT NULL REFERENCES public.bulk_quotes(id),
  buyer_id uuid NOT NULL REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  fulfillment_status text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.bulk_item_offers (
  id uuid PRIMARY KEY,
  request_id uuid NOT NULL REFERENCES public.bulk_requests(id),
  quote_id uuid NOT NULL REFERENCES public.bulk_quotes(id),
  item_id uuid NOT NULL REFERENCES public.bulk_request_items(id),
  unit_price numeric NOT NULL,
  shipping_fee numeric NOT NULL,
  extra_fee numeric NOT NULL
);
CREATE TABLE IF NOT EXISTS public.bulk_item_awards (
  item_id uuid PRIMARY KEY REFERENCES public.bulk_request_items(id),
  offer_id uuid NOT NULL REFERENCES public.bulk_item_offers(id),
  request_id uuid NOT NULL REFERENCES public.bulk_requests(id),
  buyer_id uuid NOT NULL REFERENCES auth.users(id),
  fulfillment_status text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);


-- Minimal synthetic Finance tables for authenticated Admin route QA.
CREATE TABLE IF NOT EXISTS public.commission_payouts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reseller_id uuid NOT NULL,
  amount numeric(12,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'requested',
  payment_method text,
  requested_at timestamptz NOT NULL DEFAULT now(),
  approved_at timestamptz,
  paid_at timestamptz
);
CREATE TABLE IF NOT EXISTS public.reseller_commissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reseller_id uuid NOT NULL,
  order_id uuid NOT NULL,
  amount numeric(12,2) NOT NULL DEFAULT 0,
  paid_amount numeric(12,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now()
);
