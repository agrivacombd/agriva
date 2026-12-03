-- Disposable organization Marketplace schema extension for isolated CI only.
-- Applied after the module-access foundation and before the organization migration.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE public.user_role AS ENUM ('admin','super_admin','user','farmer','seller','organization','buyer','reseller');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'product_status' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE public.product_status AS ENUM ('draft','active','inactive','out_of_stock','archived');
  END IF;
END $$;

ALTER TABLE public.profiles ALTER COLUMN role DROP DEFAULT;
ALTER TABLE public.profiles ALTER COLUMN role TYPE public.user_role USING role::text::public.user_role;
ALTER TABLE public.profiles ALTER COLUMN role SET DEFAULT 'user'::public.user_role;

-- The module-access foundation has the organization core; add the same
-- verification fields present in production before applying Marketplace scope.
ALTER TABLE public.organizations
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS organization_type text,
  ADD COLUMN IF NOT EXISTS name text;
ALTER TABLE public.organization_members
  ADD COLUMN IF NOT EXISTS member_role text NOT NULL DEFAULT 'staff',
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'active',
  ADD COLUMN IF NOT EXISTS invited_by uuid;

ALTER TABLE public.products ALTER COLUMN status DROP DEFAULT;
ALTER TABLE public.products ALTER COLUMN status TYPE public.product_status USING status::text::public.product_status;
ALTER TABLE public.products ALTER COLUMN status SET DEFAULT 'active'::public.product_status;
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS name text,
  ADD COLUMN IF NOT EXISTS slug text,
  ADD COLUMN IF NOT EXISTS category text,
  ADD COLUMN IF NOT EXISTS category_slug text,
  ADD COLUMN IF NOT EXISTS subcategory_slug text,
  ADD COLUMN IF NOT EXISTS description text,
  ADD COLUMN IF NOT EXISTS price numeric(12,2),
  ADD COLUMN IF NOT EXISTS stock numeric(12,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS unit text DEFAULT 'piece',
  ADD COLUMN IF NOT EXISTS image_url text,
  ADD COLUMN IF NOT EXISTS marketplace_channel text DEFAULT 'marketplace',
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now(),
  ADD COLUMN IF NOT EXISTS seo_title text,
  ADD COLUMN IF NOT EXISTS seo_description text,
  ADD COLUMN IF NOT EXISTS focus_keyword text,
  ADD COLUMN IF NOT EXISTS seo_keywords text[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS brand text,
  ADD COLUMN IF NOT EXISTS origin text,
  ADD COLUMN IF NOT EXISTS highlights text[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS usage_instructions text,
  ADD COLUMN IF NOT EXISTS image_alt text,
  ADD COLUMN IF NOT EXISTS image_urls text[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS reseller_commission_percent numeric(6,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS moderation_status text DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS moderation_reason text,
  ADD COLUMN IF NOT EXISTS moderated_by uuid REFERENCES auth.users(id),
  ADD COLUMN IF NOT EXISTS moderated_at timestamptz;

CREATE TABLE IF NOT EXISTS public.user_role_memberships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, role)
);
ALTER TABLE public.user_role_memberships ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.user_role_memberships TO authenticated, service_role;
GRANT ALL ON public.user_role_memberships TO service_role;
DROP POLICY IF EXISTS ci_user_role_memberships_self_read ON public.user_role_memberships;
CREATE POLICY ci_user_role_memberships_self_read ON public.user_role_memberships
  FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.has_platform_admin_access()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog, public, auth, pg_temp
AS $$ SELECT false $$;
CREATE OR REPLACE FUNCTION public.has_product_moderation_permission()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog, public, auth, pg_temp
AS $$ SELECT false $$;

CREATE TABLE IF NOT EXISTS public.marketplace_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_id uuid REFERENCES auth.users(id),
  farmer_id uuid REFERENCES auth.users(id),
  reseller_id uuid REFERENCES auth.users(id),
  product_id uuid NOT NULL REFERENCES public.products(id),
  quantity numeric(12,2) NOT NULL DEFAULT 1,
  status text NOT NULL DEFAULT 'pending',
  payment_status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  shipped_at timestamptz,
  delivered_at timestamptz
);
ALTER TABLE public.marketplace_orders ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE ON public.marketplace_orders TO authenticated;
GRANT ALL ON public.marketplace_orders TO service_role;

CREATE TABLE IF NOT EXISTS public.reseller_commissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.marketplace_orders(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending',
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.reseller_commissions TO authenticated, service_role;
GRANT ALL ON public.reseller_commissions TO service_role;

CREATE TABLE IF NOT EXISTS public.product_rank_daily_metrics (
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  market text NOT NULL,
  metric_date date NOT NULL,
  impressions bigint NOT NULL DEFAULT 0,
  listing_clicks bigint NOT NULL DEFAULT 0,
  detail_views bigint NOT NULL DEFAULT 0,
  PRIMARY KEY(product_id, market, metric_date)
);
CREATE TABLE IF NOT EXISTS public.product_rank_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  market text NOT NULL,
  event_type text NOT NULL,
  occurred_on date NOT NULL DEFAULT current_date
);
CREATE TABLE IF NOT EXISTS public.admin_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid REFERENCES auth.users(id),
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.products TO authenticated;
GRANT ALL ON public.products TO service_role;
