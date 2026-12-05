-- Seller-controlled public identity is isolated from private gardener verification data.
BEGIN;

CREATE TABLE IF NOT EXISTS public.plant_market_seller_public_profiles (
  seller_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL CHECK (char_length(btrim(display_name)) BETWEEN 2 AND 80),
  bio text NOT NULL DEFAULT '' CHECK (char_length(btrim(bio)) <= 500),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.plant_market_seller_public_profiles ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.plant_market_seller_public_profiles FROM PUBLIC, anon, authenticated;
GRANT SELECT (seller_id, display_name, bio, updated_at)
  ON public.plant_market_seller_public_profiles TO anon, authenticated;
GRANT INSERT (seller_id, display_name, bio)
  ON public.plant_market_seller_public_profiles TO authenticated;
GRANT UPDATE (seller_id, display_name, bio, updated_at)
  ON public.plant_market_seller_public_profiles TO authenticated;

DROP POLICY IF EXISTS plant_market_seller_public_profile_anon_read
  ON public.plant_market_seller_public_profiles;
CREATE POLICY plant_market_seller_public_profile_anon_read
  ON public.plant_market_seller_public_profiles
  FOR SELECT TO anon
  USING (EXISTS (
    SELECT 1 FROM public.plant_market_products p
    WHERE p.seller_id = plant_market_seller_public_profiles.seller_id
      AND p.status = 'active'
  ));

DROP POLICY IF EXISTS plant_market_seller_public_profile_authenticated_read
  ON public.plant_market_seller_public_profiles;
CREATE POLICY plant_market_seller_public_profile_authenticated_read
  ON public.plant_market_seller_public_profiles
  FOR SELECT TO authenticated
  USING (
    seller_id = (SELECT auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.plant_market_products p
      WHERE p.seller_id = plant_market_seller_public_profiles.seller_id
        AND p.status = 'active'
    )
  );

DROP POLICY IF EXISTS plant_market_seller_public_profile_owner_insert
  ON public.plant_market_seller_public_profiles;
CREATE POLICY plant_market_seller_public_profile_owner_insert
  ON public.plant_market_seller_public_profiles
  FOR INSERT TO authenticated
  WITH CHECK (seller_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS plant_market_seller_public_profile_owner_update
  ON public.plant_market_seller_public_profiles;
CREATE POLICY plant_market_seller_public_profile_owner_update
  ON public.plant_market_seller_public_profiles
  FOR UPDATE TO authenticated
  USING (seller_id = (SELECT auth.uid()))
  WITH CHECK (seller_id = (SELECT auth.uid()));

COMMENT ON TABLE public.plant_market_seller_public_profiles IS
  'Seller-entered public display name and short bio only; private Gardener profile and verification evidence are never exposed.';

COMMIT;
